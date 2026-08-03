import type { ReactNode, ElementType } from "react";

interface GlassSurfaceProps {
  children: ReactNode;
  className?: string;
  /** HTML element to render. Defaults to "div". */
  as?: ElementType;
}

/**
 * Reusable glass-morphism panel.
 * Applies the `.glass-surface` class (backdrop-filter blur + saturate,
 * elevated background, subtle border) defined in globals.css per
 * AGENTS.md §5.3 point 1.
 *
 * Pass additional Tailwind / custom classes via `className`.
 */
export default function GlassSurface({
  children,
  className = "",
  as: Tag = "div",
}: GlassSurfaceProps) {
  return (
    <Tag className={`glass-surface ${className}`.trim()}>
      {children}
    </Tag>
  );
}
