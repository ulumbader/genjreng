"use client";

import { useId, useState } from "react";
import { Music2, UploadCloud } from "lucide-react";

interface AudioDropzoneProps {
  label?: string;
  description: string;
  accept: string;
  multiple?: boolean;
  disabled?: boolean;
  error?: string | null;
  onFiles: (files: File[]) => void;
}

export default function AudioDropzone({
  label = "File audio",
  description,
  accept,
  multiple = false,
  disabled = false,
  error,
  onFiles,
}: AudioDropzoneProps) {
  const inputId = useId();
  const labelId = `${inputId}-label`;
  const descriptionId = `${inputId}-description`;
  const errorId = `${inputId}-error`;
  const [dragActive, setDragActive] = useState(false);

  const deliverFiles = (list: FileList | null) => {
    if (!list || disabled) return;
    const files = Array.from(list);
    if (files.length > 0) onFiles(multiple ? files : files.slice(0, 1));
  };

  return (
    <div className="space-y-2">
      <span id={labelId} className="block text-sm font-medium text-text-primary">{label}</span>
      <label
        htmlFor={inputId}
        onDragEnter={(event) => {
          event.preventDefault();
          if (!disabled) setDragActive(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          event.preventDefault();
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setDragActive(false);
          }
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragActive(false);
          deliverFiles(event.dataTransfer.files);
        }}
        className={`group relative flex min-h-44 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center outline-none transition-colors focus-within:ring-2 focus-within:ring-accent-magenta ${
          dragActive
            ? "border-accent-magenta bg-accent-magenta/10"
            : "border-border-subtle bg-bg-elevated hover:border-accent-magenta/50"
        } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
      >
        <input
          id={inputId}
          className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
          type="file"
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          aria-labelledby={labelId}
          aria-describedby={`${descriptionId}${error ? ` ${errorId}` : ""}`}
          aria-invalid={Boolean(error)}
          onChange={(event) => {
            deliverFiles(event.target.files);
            event.target.value = "";
          }}
        />
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-accent-magenta/10 text-accent-magenta">
          {dragActive ? <Music2 aria-hidden="true" size={24} /> : <UploadCloud aria-hidden="true" size={24} />}
        </div>
        <p className="font-medium text-text-primary">
          {dragActive ? "Lepaskan file di sini" : multiple ? "Drop audio atau pilih beberapa file" : "Drop audio atau pilih file"}
        </p>
        <p id={descriptionId} className="mt-1 text-sm text-text-secondary">
          {description}
        </p>
      </label>
      {error && (
        <p id={errorId} role="alert" className="text-sm text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
