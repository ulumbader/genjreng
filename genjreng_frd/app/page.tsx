import Link from "next/link";
import { fetchPublic } from "@/lib/fetchServer";
import GlassSurface from "@/components/GlassSurface";
import HomeError from "./HomeError";
import QuickPlaySection, { type QuickPlaySong } from "./QuickPlaySection";

/* ------------------------------------------------------------------ */
/*  Types based on API.md                                             */
/* ------------------------------------------------------------------ */

interface Genre {
  id: number;
  name: string;
}

interface Artist {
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
/*  Data fetching (server-side)                                       */
/* ------------------------------------------------------------------ */

async function getData() {
  const [genres, artists, albums, popularSongs] = await Promise.all([
    fetchPublic<Genre[]>("/genres"),
    fetchPublic<Artist[]>("/artists"),
    fetchPublic<Album[]>("/albums?sort=release_date", { revalidate: 0 }),
    fetchPublic<QuickPlaySong[]>("/songs?sort=play_count&per_page=10", { revalidate: 0 }),
  ]);
  return { genres, artists, albums: albums.slice(0, 12), popularSongs };
}

/* ------------------------------------------------------------------ */
/*  Color palette for genre chips (deterministic from index)          */
/* ------------------------------------------------------------------ */

const genreColors = [
  "from-accent-magenta/70 to-accent-orange/50",
  "from-accent-purple/70 to-accent-magenta/50",
  "from-accent-orange/70 to-accent-purple/50",
  "from-accent-magenta/60 to-accent-purple/60",
  "from-accent-orange/60 to-accent-magenta/60",
  "from-accent-purple/60 to-accent-orange/60",
];

/* ------------------------------------------------------------------ */
/*  Page component (Server Component)                                 */
/* ------------------------------------------------------------------ */

export default async function HomePage() {
  let data: Awaited<ReturnType<typeof getData>>;

  try {
    data = await getData();
  } catch {
    return <HomeError />;
  }

  const { genres, artists, albums, popularSongs } = data;

  return (
    <div className="flex flex-col gap-10 pb-8">
      {/* ========== Hero heading ========== */}
      <section>
        <h1 className="font-display text-3xl md:text-4xl font-bold tracking-tight mb-1">
          Selamat Datang
        </h1>
        <p className="text-text-secondary text-sm md:text-base">
          Jelajahi musik favoritmu di Genjreng.
        </p>
      </section>

      {/* ========== 1. Genre (horizontal scroll chips) ========== */}
      {genres.length > 0 && (
        <section>
          <h2 className="font-display text-xl font-semibold mb-4">Genre</h2>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {genres.map((genre, i) => (
              <Link
                key={genre.id}
                href={`/browse?genre_id=${genre.id}`}
                className={`flex-shrink-0 px-5 py-3 rounded-xl text-sm font-medium text-white
                           bg-gradient-to-br ${genreColors[i % genreColors.length]}
                           hover:scale-105 transition-transform duration-200`}
              >
                {genre.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ========== 2. Quick Play (most played songs) ========== */}
      {popularSongs.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="font-display text-xl font-semibold">Quick Play</h2>
            <span className="text-xs text-text-secondary">Paling sering diputar</span>
          </div>
          <QuickPlaySection songs={popularSongs} storageUrl={STORAGE_URL} />
        </section>
      )}

      {/* ========== 3. Album Terbaru (glass cards) ========== */}
      {albums.length > 0 && (
        <section>
          <h2 className="font-display text-xl font-semibold mb-4">Album Terbaru</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {albums.map((album, i) => (
              <Link key={album.id} href={`/album/${album.id}`} className="group">
                {i < 4 ? (
                  /* First 4 albums get glass-surface per AGENTS.md "signature terbatas" */
                  <GlassSurface className="rounded-xl p-3 flex flex-col gap-2 h-full
                                           hover:scale-[1.02] transition-transform duration-200">
                    <div className="aspect-square rounded-lg overflow-hidden bg-bg-elevated">
                      {album.cover_image ? (
                        <img
                          src={`${STORAGE_URL}/${album.cover_image}`}
                          alt={album.title}
                          className="w-full h-full object-cover"
                          loading={i < 4 ? "eager" : "lazy"}
                        />
                      ) : (
                        <div className="w-full h-full bg-bg-elevated flex items-center justify-center text-text-secondary text-2xl">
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
                  </GlassSurface>
                ) : (
                  /* Remaining albums: regular card */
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
                        <div className="w-full h-full bg-bg-base flex items-center justify-center text-text-secondary text-2xl">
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
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ========== 4. Artist (horizontal scroll) ========== */}
      {artists.length > 0 && (
        <section>
          <h2 className="font-display text-xl font-semibold mb-4">Artist</h2>
          <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
            {artists.slice(0, 12).map((artist) => (
              <Link
                key={artist.id}
                href={`/artist/${artist.id}`}
                className="flex-shrink-0 w-32 flex flex-col items-center gap-2 group"
              >
                <div className="w-28 h-28 rounded-full overflow-hidden bg-bg-elevated border border-border-subtle
                                group-hover:scale-105 transition-transform duration-200">
                  {artist.image ? (
                    <img
                      src={`${STORAGE_URL}/${artist.image}`}
                      alt={artist.name}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-text-secondary text-2xl">
                      ♫
                    </div>
                  )}
                </div>
                <p className="text-sm font-medium truncate text-text-primary text-center w-full">
                  {artist.name}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
