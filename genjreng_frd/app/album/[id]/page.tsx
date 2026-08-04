import Link from "next/link";
import { fetchPublic } from "@/lib/fetchServer";
import LiquidDistortionLayer from "@/components/LiquidDistortionLayer";
import AlbumSongList from "./AlbumSongList";
import AlbumError from "./AlbumError";

/* ------------------------------------------------------------------ */
/*  Types based on API.md GET /albums/{album}                         */
/* ------------------------------------------------------------------ */

interface AlbumSong {
  id: number;
  title: string;
  duration: number;
  track_number: number;
  play_count: number;
  stream_url: string;
  cover_image: string | null;
  genre: { id: number; name: string } | null;
}

interface AlbumDetail {
  id: number;
  title: string;
  cover_image: string | null;
  release_date: string | null;
  artist: { id: number; name: string };
  genre: { id: number; name: string } | null;
  songs: AlbumSong[];
}

const STORAGE_URL =
  (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8001/api/v1").replace("/api/v1", "/storage");

/* ------------------------------------------------------------------ */
/*  Page (Server Component)                                           */
/* ------------------------------------------------------------------ */

export default async function AlbumDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let album: AlbumDetail;
  try {
    album = await fetchPublic<AlbumDetail>(`/albums/${id}`, { revalidate: 60 });
  } catch {
    return <AlbumError />;
  }

  const coverUrl = album.cover_image ? `${STORAGE_URL}/${album.cover_image}` : null;
  const year = album.release_date ? new Date(album.release_date).getFullYear() : null;
  const totalDuration = album.songs.reduce((sum, s) => sum + s.duration, 0);
  const totalMin = Math.floor(totalDuration / 60);

  return (
    <div className="flex flex-col gap-8 pb-8">
      {/* ========== Hero section ========== */}
      <section className="relative -mx-4 md:-mx-6 lg:-mx-8 -mt-4 md:-mt-6 overflow-hidden">
        {/* Liquid distortion backdrop (decorative only) */}
        <div className="absolute inset-0 -z-10">
          <LiquidDistortionLayer
            id={`album-hero-${id}`}
            imageUrl={coverUrl ?? undefined}
          />
        </div>
        {/* Gradient overlay for readability */}
        <div className="absolute inset-0 -z-5 bg-gradient-to-b from-bg-base/40 via-bg-base/70 to-bg-base" />

        <div className="relative px-4 md:px-6 lg:px-8 pt-12 pb-8 flex flex-col md:flex-row gap-6 items-start md:items-end">
          {/* Cover art */}
          {coverUrl ? (
            <img
              src={coverUrl}
              alt={album.title}
              className="w-48 h-48 md:w-56 md:h-56 rounded-xl object-cover shadow-2xl flex-shrink-0"
            />
          ) : (
            <div className="w-48 h-48 md:w-56 md:h-56 rounded-xl bg-bg-elevated border border-border-subtle
                            flex items-center justify-center text-text-secondary text-5xl flex-shrink-0">
              ♪
            </div>
          )}

          {/* Album info */}
          <div className="flex flex-col gap-2 min-w-0">
            <span className="text-xs font-medium text-text-secondary uppercase tracking-wider">
              Album
            </span>
            <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight leading-tight">
              {album.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-text-secondary">
              <Link
                href={`/artist/${album.artist.id}`}
                className="font-medium text-text-primary hover:text-accent-magenta transition-colors"
              >
                {album.artist.name}
              </Link>
              <span>·</span>
              <span>{album.genre?.name ?? "Tanpa genre"}</span>
              {year && (
                <>
                  <span>·</span>
                  <span>{year}</span>
                </>
              )}
              <span>·</span>
              <span>
                {album.songs.length} lagu, {totalMin} menit
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ========== Song list (client component for play) ========== */}
      <AlbumSongList
        songs={album.songs}
        album={{ id: album.id, title: album.title, cover_image: album.cover_image }}
        artist={album.artist}
        genre={album.genre}
        storageUrl={STORAGE_URL}
      />
    </div>
  );
}
