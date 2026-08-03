"use client";

import { useEffect, useRef } from "react";

interface LiquidDistortionLayerProps {
  /**
   * Array of CSS color strings used to build the gradient behind the glass.
   * Falls back to the 3 accent colors if not provided.
   */
  colors?: string[];
  /**
   * Optional URL to an image (e.g. album cover) to use as the distortion
   * source instead of a gradient.
   */
  imageUrl?: string;
  /** Extra CSS classes for the outer container (sizing, positioning, etc). */
  className?: string;
  /** Unique ID suffix for the SVG filter so multiple instances don't clash (Kept for interface compatibility). */
  id?: string;
}

// ---------------------------------------------------------
// WEBGL SHADERS
// ---------------------------------------------------------
const VERTEX_SHADER_SRC = `
attribute vec2 a_position;
varying vec2 v_texCoord;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
  v_texCoord = a_position * 0.5 + 0.5;
  v_texCoord.y = 1.0 - v_texCoord.y; // Flip Y for WebGL texture orientation
}
`;

const FRAGMENT_SHADER_SRC = `
precision mediump float;
varying vec2 v_texCoord;
uniform sampler2D u_image;
uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_imageResolution;
uniform float u_opacity;
uniform float u_beatEnergy;

// Ashima's Simplex Noise 2D
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec2 mod289(vec2 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec3 permute(vec3 x) { return mod289(((x*34.0)+1.0)*x); }
float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
           -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy) );
  vec2 x0 = v -   i + dot(i, C.xx);
  vec2 i1;
  i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod289(i);
  vec3 p = permute( permute( i.y + vec3(0.0, i1.y, 1.0 ))
    + i.x + vec3(0.0, i1.x, 1.0 ));
  vec3 m = max(0.5 - vec3(dot(x0,x0), dot(x12.xy,x12.xy), dot(x12.zw,x12.zw)), 0.0);
  m = m*m ; m = m*m ;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * ( a0*a0 + h*h );
  vec3 g;
  g.x  = a0.x  * x0.x  + h.x  * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

void main() {
  vec2 uv = v_texCoord;
  
  // Safe resolution to prevent division by zero
  float resY = max(u_resolution.y, 1.0);
  float imgResY = max(u_imageResolution.y, 1.0);
  
  // object-fit: cover implementation
  float canvasAspect = u_resolution.x / resY;
  float imageAspect = u_imageResolution.x / imgResY;
  vec2 scale = vec2(1.0, 1.0);
  
  if (canvasAspect > imageAspect) {
    scale.y = canvasAspect / imageAspect;
  } else {
    scale.x = imageAspect / canvasAspect;
  }
  
  vec2 texUv = (uv - 0.5) / scale + 0.5;
  
  // Generate multi-octave noise flow
  vec2 noiseUv = uv * vec2(1.5, 2.0); 
  float n1 = snoise(noiseUv + vec2(u_time * 0.03, u_time * 0.04));
  float n2 = snoise(noiseUv + vec2(-u_time * 0.04, u_time * 0.02));
  
  // Apply distortion offset with beat energy
  float dispAmount = 0.018 + (u_beatEnergy * 0.055);
  vec2 displacement = vec2(n1, n2) * dispAmount;
  vec2 finalUv = texUv + displacement;
  
  vec4 color = texture2D(u_image, clamp(finalUv, 0.0, 1.0));
  
  // Brighten slightly on beat
  color.rgb += u_beatEnergy * 0.08;
  
  gl_FragColor = color * u_opacity;
}
`;

// Helper: Compile shader
function createShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error("WebGL Shader Error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

// Helper: Resolve CSS var to computed RGB color
function resolveCssColor(cssVal: string): string {
  if (!cssVal.startsWith("var(")) return cssVal;
  const tempEl = document.createElement("div");
  tempEl.style.color = cssVal;
  tempEl.style.display = "none";
  document.body.appendChild(tempEl);
  const computed = getComputedStyle(tempEl).color;
  document.body.removeChild(tempEl);
  return computed;
}

/**
 * Decorative liquid-glass distortion layer using native WebGL.
 * Fully hardware-accelerated replacement for SVG feTurbulence.
 * 
 * RULES (§5.3 point 4):
 * - pointer-events: none — this layer NEVER wraps interactive elements.
 * - Must be positioned BELOW glass content in z-index.
 * - Does NOT accept children.
 */
export default function LiquidDistortionLayer({
  colors,
  imageUrl,
  className = "",
}: LiquidDistortionLayerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Serialize colors to prevent infinite useEffect loops when inline arrays are passed
  const colorsDep = colors ? colors.join(",") : "";

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Initialize WebGL context
    const gl = canvas.getContext("webgl", { 
      alpha: true, 
      antialias: false
    });
    
    if (!gl) {
      console.warn("WebGL not supported, liquid distortion will fail gracefully.");
      return;
    }

    // Compile Shaders & Program
    const vShader = createShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fShader = createShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vShader || !fShader) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vShader);
    gl.attachShader(program, fShader);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error("WebGL Program Error:", gl.getProgramInfoLog(program));
      return;
    }
    gl.useProgram(program);

    // Setup Geometry (Full-screen quad)
    const positionBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    const positions = new Float32Array([
      -1.0, -1.0,   1.0, -1.0,  -1.0,  1.0,
      -1.0,  1.0,   1.0, -1.0,   1.0,  1.0,
    ]);
    gl.bufferData(gl.ARRAY_BUFFER, positions, gl.STATIC_DRAW);

    const positionLocation = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(positionLocation);
    gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

    // Setup Uniforms
    const timeLocation = gl.getUniformLocation(program, "u_time");
    const resolutionLocation = gl.getUniformLocation(program, "u_resolution");
    const imageResolutionLocation = gl.getUniformLocation(program, "u_imageResolution");
    const opacityLocation = gl.getUniformLocation(program, "u_opacity");
    const beatEnergyLocation = gl.getUniformLocation(program, "u_beatEnergy");

    // Setup Texture
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    let imgWidth = 1;
    let imgHeight = 1;
    let targetOpacity = 1.0;
    
    // Initialize with a transparent 1x1 pixel to prevent WebGL warnings before load
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));

    // Load Texture Data
    const loadTexture = () => {
      if (imageUrl) {
        targetOpacity = 1.0;
        
        // Proxy local backend storage URLs through Next.js rewrites to bypass CORS
        let safeUrl = imageUrl;
        try {
          const urlObj = new URL(imageUrl);
          if (urlObj.pathname.startsWith('/storage/')) {
            safeUrl = urlObj.pathname; // This will hit the Next.js rewrite in next.config.ts
          }
        } catch {
          // Ignore invalid URLs
        }

        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          imgWidth = img.width;
          imgHeight = img.height;
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        };
        img.onerror = () => console.error("WebGL failed to load image:", safeUrl);
        img.src = safeUrl;
      } else {
        // Fallback Gradient Generation using 2D Canvas
        targetOpacity = 0.55; 
        const fallbackColors = colorsDep ? colorsDep.split(",") : [
          "var(--accent-magenta)",
          "var(--accent-orange)",
          "var(--accent-purple)",
        ];
        
        const resolvedColors = fallbackColors.map(resolveCssColor);
        
        const gradCanvas = document.createElement("canvas");
        gradCanvas.width = 512;
        gradCanvas.height = 512;
        const ctx = gradCanvas.getContext("2d");
        
        if (ctx) {
          let grad;
          if (typeof ctx.createConicGradient === "function") {
            grad = ctx.createConicGradient(Math.PI, 256, 256);
          } else {
            grad = ctx.createRadialGradient(256, 256, 0, 256, 256, 256);
          }
          
          grad.addColorStop(0, resolvedColors[0] || "#FA2D48");
          grad.addColorStop(0.33, resolvedColors[1] || "#FF6B35");
          grad.addColorStop(0.66, resolvedColors[2] || "#B341F0");
          grad.addColorStop(1, resolvedColors[0] || "#FA2D48");
          
          // Fill solid background to prevent blur bleeding transparent edges
          ctx.fillStyle = resolvedColors[0] || "#FA2D48";
          ctx.fillRect(0, 0, 512, 512);

          // Pre-blur the gradient texture
          ctx.filter = "blur(40px)";
          ctx.fillStyle = grad;
          // Draw slightly oversized to prevent unblurred edge artifacts
          ctx.fillRect(-50, -50, 612, 612);
          
          imgWidth = 512;
          imgHeight = 512;
          
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, gradCanvas);
        }
      }
    };

    loadTexture();

    // Render Loop & Performance Tracking
    let time = 0;
    let previousFrameTime: number | null = null;
    let animationId: number;
    let isVisible = true;

    const observer = new IntersectionObserver(
      (entries) => { isVisible = entries[0].isIntersecting; },
      { threshold: 0 }
    );
    observer.observe(canvas);

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const render = (frameTime: number) => {
      animationId = requestAnimationFrame(render);
      
      if (!isVisible) return;

      // Responsive Canvas Sizing
      const displayWidth = canvas.clientWidth;
      const displayHeight = canvas.clientHeight;
      
      if (displayWidth === 0 || displayHeight === 0) return;

      if (canvas.width !== displayWidth || canvas.height !== displayHeight) {
        canvas.width = displayWidth;
        canvas.height = displayHeight;
        gl.viewport(0, 0, canvas.width, canvas.height);
      }

      if (!mediaQuery.matches) {
        if (previousFrameTime !== null) {
          time += Math.min(100, frameTime - previousFrameTime) / 1000;
        }
      }
      previousFrameTime = frameTime;

      gl.uniform1f(timeLocation, time);
      gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
      gl.uniform2f(imageResolutionLocation, imgWidth, imgHeight);
      gl.uniform1f(opacityLocation, targetOpacity);

      const beatEnergy = window.__beatEnergy || 0;
      gl.uniform1f(beatEnergyLocation, beatEnergy);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    animationId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationId);
      observer.disconnect();
      gl.deleteProgram(program);
      gl.deleteShader(vShader);
      gl.deleteShader(fShader);
      gl.deleteBuffer(positionBuffer);
      gl.deleteTexture(texture);
    };
  }, [imageUrl, colorsDep]);

  return (
    <canvas
      ref={canvasRef}
      className={`liquid-layer absolute inset-0 w-full h-full ${className}`.trim()}
      style={{ pointerEvents: "none" }}
      aria-hidden="true"
    />
  );
}
