"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import Modal from "@/components/Modal";
import type { AvailableArtist } from "@/types/adminUser";

interface AssignArtistModalProps {
  userName: string;
  artists: AvailableArtist[];
  onAssign: (artistId: number) => Promise<void>;
  onClose: () => void;
}

export default function AssignArtistModal({
  userName,
  artists,
  onAssign,
  onClose,
}: AssignArtistModalProps) {
  const [artistId, setArtistId] = useState(artists[0] ? String(artists[0].id) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!artistId) {
      setError("Pilih artist yang akan dihubungkan.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onAssign(Number(artistId));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Artist gagal dihubungkan.");
      setBusy(false);
    }
  }

  return (
    <Modal title={`Hubungkan Artist untuk ${userName}`} onClose={busy ? () => undefined : onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-text-secondary">
          Hanya profil artist yang belum dimiliki akun lain yang ditampilkan.
        </p>
        {artists.length ? (
          <div>
            <label htmlFor="assign-artist" className="mb-1.5 block text-sm font-medium">
              Artist
            </label>
            <select
              id="assign-artist"
              value={artistId}
              onChange={(event) => setArtistId(event.target.value)}
              className="w-full rounded-xl border border-border-subtle bg-bg-base px-3 py-2.5 text-text-primary outline-none focus:border-accent-magenta"
            >
              {artists.map((artist) => (
                <option key={artist.id} value={artist.id}>
                  {artist.name} · {artist.albums_count} album · {artist.songs_count} lagu
                </option>
              ))}
            </select>
          </div>
        ) : (
          <p className="rounded-xl border border-border-subtle bg-bg-elevated p-3 text-sm text-text-secondary">
            Tidak ada profil artist yang tersedia.
          </p>
        )}
        {error && <p role="alert" className="text-sm text-accent-magenta">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-xl px-4 py-2 text-sm text-text-secondary hover:bg-bg-elevated disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={busy || !artists.length}
            className="flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2 text-sm font-semibold text-white hover:brightness-110 disabled:opacity-50"
          >
            {busy && <Loader2 size={15} className="animate-spin" />}
            Hubungkan
          </button>
        </div>
      </form>
    </Modal>
  );
}
