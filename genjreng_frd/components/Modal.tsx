"use client";

import { useEffect } from "react";
import { X } from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import LiquidDistortionLayer from "@/components/LiquidDistortionLayer";

export default function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-2xl">
        <LiquidDistortionLayer id="playlist-modal" />
        <GlassSurface
          className="relative z-10 max-h-[90vh] overflow-y-auto rounded-2xl p-5"
          as="section"
        >
          <div className="mb-5 flex items-center justify-between gap-4">
            <h2 className="font-display text-xl font-semibold">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary"
              aria-label="Tutup modal"
            >
              <X size={18} />
            </button>
          </div>
          {children}
        </GlassSurface>
      </div>
    </div>
  );
}
