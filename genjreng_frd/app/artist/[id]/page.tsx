import Link from "next/link";
import { fetchPublic } from "@/lib/fetchServer";
import LiquidDistortionLayer from "@/components/LiquidDistortionLayer";
import ArtistError from "./ArtistError";

/* ------------------------------------------------------------------ */
/*  Types based on API.md                                             */
/* ------------------------------------------------------------------ */

interface ArtistDetail {
  id: number;
  name: string;
  bio: string | null;
  image: string | null;
}

interface Album {
  id: number;
  title: string;
  cover_image: string | null;
  release_date: string | null;
  artist: { id: number; name: string };
  genre: { id: number; name: string } | null;
}

const STORAGE_URL =
  (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8001/api/v1").replace("/api/v1", "/storage");

/* ------------------------------------------------------------------ */
/*  Page (Server Component)                                           */
/* ------------------------------------------------------------------ */

export default async function ArtistDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let artist: ArtistDetail;
  let albums: Album[];

  try {
    [artist, albums] = await Promise.all([
      fetchPublic<ArtistDetail>(`/artists/${id}`, { revalidate: 60 }),
      fetchPublic<Album[]>(`/albums?artist_id=${id}`, { revalidate: 60 }),
    ]);
  } catch {
    return <ArtistError />;
  }

  const imageUrl = artist.image ? `${STORAGE_URL}/${artist.image}` : null;

  return (
    <div className="flex flex-col gap-8 pb-8">
      {/* ========== Hero section ========== */}
      <section className="relative -mx-4 md:-mx-6 lg:-mx-8 -mt-4 md:-mt-6 overflow-hidden">
        {/* Liquid distortion backdrop */}
        <div className="absolute inset-0 -z-10">
          <LiquidDistortionLayer
            id={`artist-hero-${id}`}
            imageUrl={imageUrl ?? undefined}
          />
        </div>
        <div className="absolute inset-0 -z-5 bg-gradient-to-b from-bg-base/40 via-bg-base/70 to-bg-base" />

        <div className="relative px-4 md:px-6 lg:px-8 pt-12 pb-8 flex flex-col md:flex-row gap-6 items-start md:items-end">
          {/* Artist image */}
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={artist.name}
              className="w-44 h-44 md:w-52 md:h-52 rounded-full object-cover shadow-2xl flex-shrink-0
                         border-4 border-border-subtle"
            />
          ) : (
            <div className="w-44 h-44 md:w-52 md:h-52 rounded-full bg-bg-elevated border-4 border-border-subtle
                            flex items-center justify-center text-text-secondary text-5xl flex-shrink-0">
              ♫
            </div>
          )}

          {/* Artist info */}
          <div className="flex flex-col gap-2 min-w-0">
            <span className="text-xs font-medium text-text-secondary uppercase tracking-wider">
              Artist
            </span>
            <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight leading-tight">
              {artist.name}
            </h1>
            {artist.bio && (
              <p className="text-sm text-text-secondary leading-relaxed max-w-lg">
                {artist.bio}
              </p>
            )}
            <p className="text-xs text-text-secondary">
              {albums.length} album
            </p>
          </div>
        </div>
      </section>

      {/* ========== Discography ========== */}
      {albums.length > 0 ? (
        <section>
          <h2 className="font-display text-xl font-semibold mb-4">Diskografi</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {albums.map((album) => (
              <Link key={album.id} href={`/album/${album.id}`} className="group">
                <div className="rounded-xl bg-bg-elevated border border-border-subtle p-3
                                flex flex-col gap-2 h-full
                                hover:scale-[1.02] transition-transform duration-200">
                  <div className="aspect-square rounded-lg overflow-hidden bg-bg-base">
                    {album.cover_image ? (
                      <img
                        src={`${STORAGE_URL}/${album.cover_image}`}
                        alt={album.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-text-secondary text-2xl">
                        ♪
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate text-text-primary">
                      {album.title}
                    </p>
                    <p className="text-xs truncate text-text-secondary">
                      {[
                        album.release_date ? new Date(album.release_date).getFullYear() : null,
                        album.genre?.name,
                      ].filter(Boolean).join(" · ") || "Tanpa genre"}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      ) : (
        <p className="text-text-secondary text-sm text-center py-8">
          Belum ada album dari artist ini.
        </p>
      )}
    </div>
  );
}
