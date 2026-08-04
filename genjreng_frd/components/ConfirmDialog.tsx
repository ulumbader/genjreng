"use client";

import { Loader2 } from "lucide-react";
import Modal from "@/components/Modal";

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
  busy?: boolean;
  error?: string;
  tone?: "danger" | "primary";
}

export default function ConfirmDialog({
  title,
  description,
  confirmLabel,
  onConfirm,
  onClose,
  busy = false,
  error = "",
  tone = "danger",
}: ConfirmDialogProps) {
  return (
    <Modal title={title} onClose={busy ? () => undefined : onClose}>
      <div className="space-y-5">
        <p className="text-sm leading-6 text-text-secondary">{description}</p>
        {error && (
          <p role="alert" className="rounded-xl border border-accent-magenta/30 bg-accent-magenta/10 px-3 py-2 text-sm text-accent-magenta">
            {error}
          </p>
        )}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-xl px-4 py-2 text-sm text-text-secondary transition-colors hover:bg-bg-elevated hover:text-text-primary disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => void onConfirm()}
            disabled={busy}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 ${
              tone === "danger" ? "bg-accent-magenta" : "bg-accent-purple"
            }`}
          >
            {busy && <Loader2 size={15} className="animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
