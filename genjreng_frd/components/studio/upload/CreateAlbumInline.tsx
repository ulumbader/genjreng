"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { LoaderCircle, Plus } from "lucide-react";
import { ApiError } from "@/lib/api";

interface GenreOption {
  id: number;
  name: string;
}

interface CreateAlbumInlineProps<TAlbum> {
  genres: GenreOption[];
  coverMaxMb?: number;
  disabled?: boolean;
  onCreate: (formData: FormData) => Promise<TAlbum>;
  onCreated: (album: TAlbum) => void;
}

export default function CreateAlbumInline<TAlbum>({
  genres,
  coverMaxMb = 2,
  disabled = false,
  onCreate,
  onCreated,
}: CreateAlbumInlineProps<TAlbum>) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const submittingRef = useRef(false);
  const id = useId();
  const titleErrorId = `${id}-title-error`;
  const genreErrorId = `${id}-genre-error`;
  const coverErrorId = `${id}-cover-error`;
  const releaseDateErrorId = `${id}-release-date-error`;

  const clearFeedback = () => {
    setError(null);
    setFieldErrors({});
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (disabled || submittingRef.current) return;

    const form = event.currentTarget;
    submittingRef.current = true;
    setSubmitting(true);
    clearFeedback();
    let album: TAlbum;
    try {
      album = await onCreate(new FormData(form));
    } catch (caught) {
      if (caught instanceof ApiError) {
        setError(caught.message);
        setFieldErrors(caught.errors);
      } else {
        setError("Album belum dapat dibuat. Periksa koneksi lalu coba lagi.");
      }
      return;
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }

    form.reset();
    clearFeedback();
    setOpen(false);
    onCreated(album);
  };

  if (!open) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => {
          clearFeedback();
          setOpen(true);
        }}
        className="inline-flex items-center gap-2 rounded-xl border border-border-subtle px-3 py-2 text-sm font-medium text-text-primary hover:bg-bg-elevated focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-magenta disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus aria-hidden="true" size={16} /> Buat Album Baru
      </button>
    );
  }

  return (
    <form
      onSubmit={submit}
      aria-busy={submitting}
      className="space-y-4 rounded-xl border border-border-subtle bg-bg-elevated p-4"
    >
      <div>
        <h3 className="font-display font-semibold text-text-primary">Album baru</h3>
        <p className="text-sm text-text-secondary">Album langsung dipilih setelah berhasil dibuat.</p>
      </div>
      {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Judul album</span>
        <input
          name="title"
          required
          maxLength={255}
          disabled={disabled || submitting}
          aria-invalid={Boolean(fieldErrors.title?.length)}
          aria-describedby={fieldErrors.title?.length ? titleErrorId : undefined}
          className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2 outline-none focus:border-accent-magenta"
        />
        {fieldErrors.title?.[0] && <span id={titleErrorId} className="text-sm text-red-400">{fieldErrors.title[0]}</span>}
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Genre</span>
        <select
          name="genre_id"
          disabled={disabled || submitting}
          aria-invalid={Boolean(fieldErrors.genre_id?.length)}
          aria-describedby={fieldErrors.genre_id?.length ? genreErrorId : undefined}
          className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2 outline-none focus:border-accent-magenta"
        >
          <option value="">Tanpa genre</option>
          {genres.map((genre) => <option key={genre.id} value={genre.id}>{genre.name}</option>)}
        </select>
        {fieldErrors.genre_id?.[0] && <span id={genreErrorId} className="text-sm text-red-400">{fieldErrors.genre_id[0]}</span>}
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Cover album (opsional)</span>
        <span className="block text-xs text-text-secondary">JPG, JPEG, PNG, GIF, atau WebP; maks. {coverMaxMb} MB.</span>
        <input
          name="cover_image"
          type="file"
          accept=".jpg,.jpeg,.png,.gif,.webp"
          disabled={disabled || submitting}
          aria-invalid={Boolean(fieldErrors.cover_image?.length)}
          aria-describedby={fieldErrors.cover_image?.length ? coverErrorId : undefined}
          className="block w-full text-sm text-text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-accent-magenta/10 file:px-3 file:py-2 file:text-accent-magenta"
        />
        {fieldErrors.cover_image?.[0] && <span id={coverErrorId} className="text-sm text-red-400">{fieldErrors.cover_image[0]}</span>}
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Tanggal rilis (opsional)</span>
        <input
          name="release_date"
          type="date"
          disabled={disabled || submitting}
          aria-invalid={Boolean(fieldErrors.release_date?.length)}
          aria-describedby={fieldErrors.release_date?.length ? releaseDateErrorId : undefined}
          className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2 outline-none focus:border-accent-magenta"
        />
        {fieldErrors.release_date?.[0] && <span id={releaseDateErrorId} className="text-sm text-red-400">{fieldErrors.release_date[0]}</span>}
      </label>
      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          disabled={submitting}
          onClick={() => {
            clearFeedback();
            setOpen(false);
          }}
          className="rounded-xl px-4 py-2 text-sm text-text-secondary hover:bg-bg-elevated disabled:cursor-not-allowed disabled:opacity-50"
        >
          Batal
        </button>
        <button type="submit" disabled={disabled || submitting} className="inline-flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2 text-sm font-medium text-white disabled:opacity-50">
          {submitting && <LoaderCircle aria-hidden="true" className="animate-spin motion-reduce:animate-none" size={16} />} Simpan Album
        </button>
      </div>
    </form>
  );
}
