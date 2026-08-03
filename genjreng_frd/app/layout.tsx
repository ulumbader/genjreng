import type { Metadata } from "next";
import { Space_Grotesk, Inter, IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import AppShell from "@/components/AppShell";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Genjreng",
  description: "Platform streaming musik Genjreng",
};

/**
 * Inline script executed BEFORE hydration to set data-theme on <html>.
 * Reads from localStorage (Zustand persist key "genjreng-theme"),
 * falls back to prefers-color-scheme, defaults to "dark".
 * Prevents theme flash on initial load.
 */
const themeInitScript = `
(function(){
  try {
    var stored = localStorage.getItem("genjreng-theme");
    if (stored) {
      var parsed = JSON.parse(stored);
      if (parsed && parsed.state && (parsed.state.theme === "dark" || parsed.state.theme === "light")) {
        document.documentElement.setAttribute("data-theme", parsed.state.theme);
        return;
      }
    }
  } catch(e) {}
  var prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.setAttribute("data-theme", prefersDark ? "dark" : "light");
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${spaceGrotesk.variable} ${inter.variable} ${ibmPlexMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-bg-base text-text-primary font-body">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}

