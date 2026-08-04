import Link from "next/link";
import { fetchPublic } from "@/lib/fetchServer";
import BrowseError from "./BrowseError";

interface Album {
  id: number;
  title: string;
  cover_image: string | null;
  release_date: string | null;
  artist: { id: number; name: string };
  genre: { id: number; name: string } | null;
}

interface Genre {
  id: number;
  name: string;
}

const STORAGE_URL =
  (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8001/api/v1").replace("/api/v1", "/storage");

/**
 * Browse page — filter albums by genre.
 * URL: /browse?genre_id=X
 */
export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<{ genre_id?: string }>;
}) {
  const resolvedParams = await searchParams;
  const genreId = resolvedParams.genre_id;

  let albums: Album[] = [];
  let genres: Genre[] = [];
  let currentGenre: Genre | null = null;

  try {
    const path = genreId ? `/albums?genre_id=${genreId}` : "/albums";
    [albums, genres] = await Promise.all([
      fetchPublic<Album[]>(path),
      fetchPublic<Genre[]>("/genres"),
    ]);
    if (genreId) {
      currentGenre = genres.find((g) => g.id === Number(genreId)) ?? null;
    }
  } catch {
    return <BrowseError />;
  }

  return (
    <div className="flex flex-col gap-8 pb-8">
      <section>
        <h1 className="font-display text-3xl font-bold tracking-tight mb-1">
          {currentGenre ? currentGenre.name : "Semua Album"}
        </h1>
        <p className="text-text-secondary text-sm">
          {currentGenre
            ? `Menampilkan album genre ${currentGenre.name}`
            : "Jelajahi semua album yang tersedia"}
        </p>
      </section>

      {/* Genre filter chips */}
      <div className="flex gap-2 flex-wrap">
        <Link
          href="/browse"
          className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors
                     ${!genreId
                       ? "bg-accent-magenta text-white"
                       : "bg-bg-elevated border border-border-subtle text-text-secondary hover:text-text-primary"}`}
        >
          Semua
        </Link>
        {genres.map((genre) => (
          <Link
            key={genre.id}
            href={`/browse?genre_id=${genre.id}`}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors
                       ${String(genre.id) === genreId
                         ? "bg-accent-magenta text-white"
                         : "bg-bg-elevated border border-border-subtle text-text-secondary hover:text-text-primary"}`}
          >
            {genre.name}
          </Link>
        ))}
      </div>

      {/* Album grid */}
      {albums.length > 0 ? (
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
                    {album.artist.name}
                  </p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <p className="text-text-secondary text-sm py-8 text-center">
          Tidak ada album ditemukan.
        </p>
      )}
    </div>
  );
}
