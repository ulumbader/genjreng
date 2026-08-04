"use client";

import { useId } from "react";
import { ChevronDown } from "lucide-react";

interface GenreOption {
  id: number;
  name: string;
}

interface SongAdvancedFieldsProps {
  genres: GenreOption[];
  genreId?: number;
  trackNumber?: number;
  coverFile?: File;
  coverError?: string | null;
  genreError?: string | null;
  trackError?: string | null;
  coverMaxMb: number;
  disabled?: boolean;
  onGenreChange: (genreId: number | undefined) => void;
  onTrackChange: (trackNumber: number | undefined) => void;
  onCoverChange: (cover: File | undefined) => void;
}

export default function SongAdvancedFields({
  genres,
  genreId,
  trackNumber,
  coverFile,
  coverError,
  genreError,
  trackError,
  coverMaxMb,
  disabled = false,
  onGenreChange,
  onTrackChange,
  onCoverChange,
}: SongAdvancedFieldsProps) {
  const id = useId();
  const coverErrorId = `${id}-cover-error`;
  const genreErrorId = `${id}-genre-error`;
  const trackErrorId = `${id}-track-error`;
  const hasError = Boolean(coverError || genreError || trackError);

  return (
    <details className="group rounded-xl border border-border-subtle bg-bg-elevated">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-magenta">
        Pengaturan Lanjutan
        <span className="flex items-center gap-2">
          {hasError && <span className="text-xs text-red-400">Perlu diperbaiki</span>}
          <ChevronDown aria-hidden="true" className="transition-transform group-open:rotate-180" size={17} />
        </span>
      </summary>
      <div className="grid gap-4 border-t border-border-subtle p-4 md:grid-cols-2">
        <label className="space-y-1.5">
          <span className="block text-sm text-text-secondary">Genre override</span>
          <select
            value={genreId ?? ""}
            disabled={disabled}
            aria-invalid={Boolean(genreError)}
            aria-describedby={genreError ? genreErrorId : undefined}
            onChange={(event) => onGenreChange(event.target.value ? Number(event.target.value) : undefined)}
            className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2 outline-none focus:border-accent-magenta"
          >
            <option value="">Ikuti genre album</option>
            {genres.map((genre) => <option key={genre.id} value={genre.id}>{genre.name}</option>)}
          </select>
          {genreError && <span id={genreErrorId} role="alert" className="block text-sm text-red-400">{genreError}</span>}
        </label>
        <label className="space-y-1.5">
          <span className="block text-sm text-text-secondary">Nomor track manual</span>
          <input
            type="number"
            min={1}
            value={trackNumber ?? ""}
            disabled={disabled}
            placeholder="Otomatis"
            aria-invalid={Boolean(trackError)}
            aria-describedby={trackError ? trackErrorId : undefined}
            onChange={(event) => onTrackChange(event.target.value ? Number(event.target.value) : undefined)}
            className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2 font-mono tabular-nums outline-none focus:border-accent-magenta"
          />
          {trackError && <span id={trackErrorId} role="alert" className="block text-sm text-red-400">{trackError}</span>}
        </label>
        <label className="space-y-1.5 md:col-span-2">
          <span className="block text-sm text-text-secondary">Cover lagu khusus (maks. {coverMaxMb} MB)</span>
          <span className="block text-xs text-text-secondary">JPG, JPEG, PNG, GIF, atau WebP.</span>
          <input
            type="file"
            accept=".jpg,.jpeg,.png,.gif,.webp"
            disabled={disabled}
            aria-invalid={Boolean(coverError)}
            aria-describedby={coverError ? coverErrorId : undefined}
            onChange={(event) => {
              onCoverChange(event.target.files?.[0]);
              event.target.value = "";
            }}
            className="block w-full text-sm text-text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-accent-magenta/10 file:px-3 file:py-2 file:text-accent-magenta"
          />
          {coverFile && <span className="block truncate text-xs text-text-secondary">Dipilih: {coverFile.name}</span>}
          {coverError && <span id={coverErrorId} role="alert" className="block text-sm text-red-400">{coverError}</span>}
        </label>
      </div>
    </details>
  );
}
