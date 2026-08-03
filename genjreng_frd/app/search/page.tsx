"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Disc3,
  Music,
  Pause,
  Play,
  RefreshCw,
  Search as SearchIcon,
  User as UserIcon,
  X,
} from "lucide-react";
import LikeButton from "@/components/LikeButton";
import AddToPlaylistButton from "@/components/AddToPlaylistButton";
import { api, ApiError } from "@/lib/api";
import { mediaUrl } from "@/lib/mediaUrl";
import { usePlayerStore, type PlayerSong } from "@/store/playerStore";

/* ------------------------------------------------------------------ */
/*  Types — based on API.md Search response shape                     */
/* ------------------------------------------------------------------ */

interface SearchSong {
  id: number;
  title: string;
  stream_url: string;
  cover_image: string | null;
}

interface SearchAlbum {
  id: number;
  title: string;
  cover_image: string | null;
}

interface SearchArtist {
  id: number;
  name: string;
  image: string | null;
}

interface SearchResult {
  songs: SearchSong[];
  albums: SearchAlbum[];
  artists: SearchArtist[];
}

/* ------------------------------------------------------------------ */
/*  Debounce hook                                                     */
/* ------------------------------------------------------------------ */

function useDebounce(value: string, delayMs: number): string {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return debounced;
}

/* ------------------------------------------------------------------ */
/*  Page                                                              */
/* ------------------------------------------------------------------ */

export default function SearchPage() {
  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query.trim(), 400);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playSong = usePlayerStore((s) => s.playSong);
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  const search = useCallback(async (q: string) => {
    if (!q) {
      setResult(null);
      setHasSearched(false);
      return;
    }
    setLoading(true);
    setError("");
    setHasSearched(true);
    try {
      const data = await api<SearchResult>(`/search?q=${encodeURIComponent(q)}`);
      setResult(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Pencarian gagal.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void search(debouncedQuery), 0);
    return () => window.clearTimeout(timer);
  }, [debouncedQuery, search]);

  /* Play a search result song */
  function handlePlaySong(song: SearchSong) {
    if (currentSong?.id === song.id) {
      togglePlay();
      return;
    }
    const playerSong: PlayerSong = {
      id: song.id,
      title: song.title,
      duration: 0,
      track_number: 0,
      play_count: 0,
      stream_url: song.stream_url,
      cover_image: song.cover_image,
    };
    // Build queue from all search result songs
    const queue: PlayerSong[] = (result?.songs ?? [song]).map((s) => ({
      id: s.id,
      title: s.title,
      duration: 0,
      track_number: 0,
      play_count: 0,
      stream_url: s.stream_url,
      cover_image: s.cover_image,
    }));
    playSong(playerSong, queue);
  }

  const isEmpty =
    result &&
    result.songs.length === 0 &&
    result.albums.length === 0 &&
    result.artists.length === 0;

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Search input */}
      <div className="sticky top-0 z-10 pt-1 pb-3 bg-bg-base">
        <div className="relative">
          <SearchIcon
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary pointer-events-none"
          />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari lagu, album, atau artis…"
            autoFocus
            className="w-full rounded-xl border border-border-subtle bg-bg-elevated
                       py-3 pl-10 pr-10 text-sm text-text-primary
                       placeholder:text-text-secondary
                       focus:outline-none focus:ring-2 focus:ring-accent-magenta/40
                       transition-shadow"
          />
          {query && (
            <button
              type="button"
              onClick={() => { setQuery(""); inputRef.current?.focus(); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5
                         text-text-secondary hover:text-text-primary cursor-pointer"
              aria-label="Hapus pencarian"
            >
              <X size={16} />
            </button>
          )}
        </div>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex flex-col gap-3 animate-pulse">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-12 rounded-xl bg-bg-elevated" />
          ))}
        </div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
          <AlertCircle size={40} className="text-accent-magenta" />
          <p className="text-sm text-text-secondary">{error}</p>
          <button
            type="button"
            onClick={() => void search(debouncedQuery)}
            className="flex items-center gap-2 rounded-xl bg-accent-magenta px-4 py-2 text-sm text-white"
          >
            <RefreshCw size={15} /> Coba Lagi
          </button>
        </div>
      )}

      {/* Empty state — belum search */}
      {!hasSearched && !loading && !error && (
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
          <SearchIcon size={48} className="text-text-secondary/40" />
          <p className="text-text-secondary text-sm">
            Ketik sesuatu untuk mulai mencari lagu, album, atau artis.
          </p>
        </div>
      )}

      {/* Empty state — tidak ketemu */}
      {hasSearched && !loading && !error && isEmpty && (
        <div className="flex flex-col items-center justify-center gap-3 py-20 text-center">
          <Music size={48} className="text-text-secondary/40" />
          <p className="text-text-secondary text-sm">
            Tidak ada hasil untuk <span className="font-semibold text-text-primary">&ldquo;{debouncedQuery}&rdquo;</span>
          </p>
          <p className="text-text-secondary/60 text-xs">
            Coba kata kunci lain atau periksa ejaan.
          </p>
        </div>
      )}

      {/* Results */}
      {result && !loading && !error && !isEmpty && (
        <div className="flex flex-col gap-8">
          {/* Songs */}
          {result.songs.length > 0 && (
            <section>
              <h2 className="font-display text-lg font-semibold mb-3 flex items-center gap-2">
                <Music size={18} className="text-accent-magenta" />
                Lagu
              </h2>
              <div className="flex flex-col">
                {result.songs.map((song, idx) => {
                  const isActive = currentSong?.id === song.id;
                  const isThisPlaying = isActive && isPlaying;
                  return (
                    <div
                      key={song.id}
                      className={`group grid grid-cols-[2rem_1fr_auto] items-center gap-3
                                  px-3 py-2.5 rounded-lg transition-colors duration-100
                                  ${isActive ? "bg-bg-elevated" : "hover:bg-bg-elevated"}`}
                    >
                      {/* Play button */}
                      <button
                        type="button"
                        onClick={() => handlePlaySong(song)}
                        className="w-8 h-8 flex items-center justify-center rounded-full
                                   text-text-secondary hover:text-text-primary cursor-pointer"
                        aria-label={isThisPlaying ? `Pause ${song.title}` : `Play ${song.title}`}
                      >
                        {isActive ? (
                          isThisPlaying ? (
                            <Pause size={14} fill="currentColor" className="text-accent-magenta" />
                          ) : (
                            <Play size={14} fill="currentColor" className="text-accent-magenta" />
                          )
                        ) : (
                          <>
                            <span className="group-hover:hidden text-xs font-mono tabular-nums">
                              {idx + 1}
                            </span>
                            <Play size={14} fill="currentColor" className="hidden group-hover:block" />
                          </>
                        )}
                      </button>

                      {/* Title */}
                      <p className={`text-sm font-medium truncate ${isActive ? "text-accent-magenta" : "text-text-primary"}`}>
                        {song.title}
                      </p>

                      {/* Actions */}
                      <div className="flex items-center gap-1">
                        <LikeButton songId={song.id} />
                        <AddToPlaylistButton songId={song.id} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Albums */}
          {result.albums.length > 0 && (
            <section>
              <h2 className="font-display text-lg font-semibold mb-3 flex items-center gap-2">
                <Disc3 size={18} className="text-accent-orange" />
                Album
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {result.albums.map((album) => (
                  <Link
                    key={album.id}
                    href={`/album/${album.id}`}
                    className="group flex flex-col gap-2 rounded-xl p-3
                               hover:bg-bg-elevated transition-colors"
                  >
                    <div className="relative aspect-square w-full rounded-lg bg-bg-elevated border border-border-subtle
                                     flex items-center justify-center overflow-hidden
                                     group-hover:border-accent-orange/30 transition-colors">
                      <Disc3 size={32} className="text-text-secondary/40" />
                      {mediaUrl(album.cover_image) && (
                        <img
                          src={mediaUrl(album.cover_image)}
                          alt={`Cover ${album.title}`}
                          loading="lazy"
                          onError={(event) => event.currentTarget.remove()}
                          className="absolute inset-0 size-full object-cover"
                        />
                      )}
                    </div>
                    <p className="text-sm font-medium truncate text-text-primary group-hover:text-accent-orange transition-colors">
                      {album.title}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Artists */}
          {result.artists.length > 0 && (
            <section>
              <h2 className="font-display text-lg font-semibold mb-3 flex items-center gap-2">
                <UserIcon size={18} className="text-accent-purple" />
                Artis
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {result.artists.map((artist) => (
                  <Link
                    key={artist.id}
                    href={`/artist/${artist.id}`}
                    className="group flex flex-col items-center gap-2 rounded-xl p-3
                               hover:bg-bg-elevated transition-colors"
                  >
                    <div className="relative size-20 rounded-full bg-bg-elevated border border-border-subtle
                                     flex items-center justify-center overflow-hidden
                                     group-hover:border-accent-purple/30 transition-colors">
                      <UserIcon size={28} className="text-text-secondary/40" />
                      {mediaUrl(artist.image) && (
                        <img
                          src={mediaUrl(artist.image)}
                          alt={artist.name}
                          loading="lazy"
                          onError={(event) => event.currentTarget.remove()}
                          className="absolute inset-0 size-full object-cover"
                        />
                      )}
                    </div>
                    <p className="text-sm font-medium truncate text-text-primary text-center
                                  group-hover:text-accent-purple transition-colors">
                      {artist.name}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
