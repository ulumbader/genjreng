"use client";

import { useId } from "react";

interface AlbumOption {
  id: number;
  title: string;
  genre?: { id: number; name: string } | null;
}

interface AlbumPickerProps {
  albums: AlbumOption[];
  value: number | null;
  loading?: boolean;
  disabled?: boolean;
  error?: string | null;
  onChange: (albumId: number | null) => void;
}

export default function AlbumPicker({
  albums,
  value,
  loading = false,
  disabled = false,
  error,
  onChange,
}: AlbumPickerProps) {
  const selectId = useId();
  const emptyId = `${selectId}-empty`;
  const errorId = `${selectId}-error`;
  const describedBy = [
    !loading && albums.length === 0 && !error ? emptyId : null,
    error ? errorId : null,
  ].filter(Boolean).join(" ") || undefined;

  return (
    <div className="space-y-2">
      <label htmlFor={selectId} className="block text-sm font-medium text-text-primary">
        Album
      </label>
      <select
        id={selectId}
        value={value ?? ""}
        disabled={disabled || loading}
        onChange={(event) => onChange(event.target.value ? Number(event.target.value) : null)}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2.5 text-text-primary outline-none focus:border-accent-magenta disabled:cursor-not-allowed disabled:opacity-50"
      >
        <option value="">{loading ? "Memuat album…" : "Pilih album milik Anda"}</option>
        {albums.map((album) => (
          <option key={album.id} value={album.id}>
            {album.title}{album.genre ? ` — ${album.genre.name}` : ""}
          </option>
        ))}
      </select>
      {!loading && albums.length === 0 && !error && (
        <p id={emptyId} role="status" className="text-sm text-text-secondary">
          Belum ada album. Buat album terlebih dahulu.
        </p>
      )}
      {error && <p id={errorId} role="alert" className="text-sm text-red-400">{error}</p>}
    </div>
  );
}
