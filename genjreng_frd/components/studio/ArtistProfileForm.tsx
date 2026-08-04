"use client";

import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import GlassSurface from "@/components/GlassSurface";
import { api, ApiError } from "@/lib/api";
import { mediaUrl } from "@/lib/mediaUrl";
import type { StudioArtist } from "@/types/studio";

interface ArtistProfileFormProps {
  artist: StudioArtist | null;
  defaultName: string;
  onSaved: (artist: StudioArtist) => void | Promise<void>;
}

export default function ArtistProfileForm({ artist, defaultName, onSaved }: ArtistProfileFormProps) {
  const [name, setName] = useState(artist?.name ?? defaultName);
  const [bio, setBio] = useState(artist?.bio ?? "");
  const [image, setImage] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [generalError, setGeneralError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setGeneralError("");
    setFieldErrors({});

    const formData = new FormData();
    formData.set("_method", "PATCH");
    formData.set("name", name.trim());
    // Send an empty value too so an existing bio can be cleared.
    formData.set("bio", bio.trim());
    if (image) formData.set("image", image);

    try {
      const saved = await api<StudioArtist>("/studio/profile", {
        method: "POST",
        formData,
      });
      await onSaved(saved);
      setImage(null);
    } catch (reason) {
      if (reason instanceof ApiError) {
        setFieldErrors(reason.errors);
        setGeneralError(reason.message);
      } else {
        setGeneralError("Profil Artist gagal disimpan.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <GlassSurface className="rounded-2xl p-5 md:p-7">
      <form onSubmit={submit} className="space-y-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex size-24 flex-shrink-0 items-center justify-center overflow-hidden rounded-full border border-border-subtle bg-bg-elevated">
            {artist?.image ? (
              <img src={mediaUrl(artist.image)} alt={`Foto ${artist.name}`} className="size-full object-cover" />
            ) : (
              <span className="font-display text-2xl font-bold text-text-secondary">
                {(name || defaultName).slice(0, 1).toUpperCase()}
              </span>
            )}
          </div>
          <div className="flex-1">
            <label htmlFor="artist-image" className="mb-1.5 block text-sm font-medium">Foto Artist</label>
            <input
              id="artist-image"
              type="file"
              accept="image/jpeg,image/png,image/gif,image/webp"
              onChange={(event) => setImage(event.target.files?.[0] ?? null)}
              className="w-full text-sm text-text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-bg-elevated file:px-3 file:py-2 file:text-text-primary"
            />
            <p className="mt-1 text-xs text-text-secondary">JPEG, PNG, GIF, atau WebP. Kosongkan jika tidak diubah.</p>
            {fieldErrors.image?.map((message) => <p key={message} className="mt-1 text-xs text-accent-magenta">{message}</p>)}
          </div>
        </div>

        <div>
          <label htmlFor="artist-name" className="mb-1.5 block text-sm font-medium">Nama Artist</label>
          <input
            id="artist-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
            maxLength={255}
            className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2.5 outline-none focus:border-accent-magenta"
          />
          {fieldErrors.name?.map((message) => <p key={message} className="mt-1 text-xs text-accent-magenta">{message}</p>)}
        </div>

        <div>
          <label htmlFor="artist-bio" className="mb-1.5 block text-sm font-medium">Bio</label>
          <textarea
            id="artist-bio"
            value={bio}
            onChange={(event) => setBio(event.target.value)}
            rows={6}
            placeholder="Ceritakan musik dan perjalanan Anda."
            className="w-full resize-y rounded-xl border border-border-subtle bg-bg-base px-3 py-2.5 outline-none focus:border-accent-magenta"
          />
          {fieldErrors.bio?.map((message) => <p key={message} className="mt-1 text-xs text-accent-magenta">{message}</p>)}
        </div>

        {generalError && <p role="alert" className="rounded-xl border border-accent-magenta/20 bg-accent-magenta/10 px-3 py-2 text-sm text-accent-magenta">{generalError}</p>}

        <button type="submit" disabled={busy} className="flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2.5 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          {artist ? "Simpan Perubahan" : "Buat Profil Artist"}
        </button>
      </form>
    </GlassSurface>
  );
}
