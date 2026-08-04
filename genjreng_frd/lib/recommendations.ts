import type { PlayerSong } from "../store/playerStore.ts";
import {
  RECOMMENDATION_REASON_CODES,
  RECOMMENDATION_STRATEGIES,
  type HomeRecommendationData,
  type RecommendationAlbum,
  type RecommendationArtist,
  type RecommendationGenre,
  type RecommendationIdentity,
  type RecommendationItem,
  type RecommendationReason,
  type RecommendationReasonCode,
  type RecommendationSection,
  type RecommendationSong,
  type RecommendationStrategy,
} from "../types/recommendation.ts";

type UnknownRecord = Record<string, unknown>;

export type RecommendationSource = "loading" | "personalized" | "popular";

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isNonNegativeNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isPositiveInteger(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) > 0;
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === "string";
}

function isStrategy(value: unknown): value is RecommendationStrategy {
  return RECOMMENDATION_STRATEGIES.some((strategy) => strategy === value);
}

function isReasonCode(value: unknown): value is RecommendationReasonCode {
  return RECOMMENDATION_REASON_CODES.some((code) => code === value);
}

function parseArtist(value: unknown): RecommendationArtist | null {
  if (!isRecord(value) || !isPositiveInteger(value.id) || !isNonEmptyString(value.name)) {
    return null;
  }

  return { id: value.id, name: value.name };
}

function parseAlbum(value: unknown): RecommendationAlbum | null | undefined {
  if (value === null) return null;
  if (
    !isRecord(value)
    || !isPositiveInteger(value.id)
    || !isNonEmptyString(value.title)
    || !(value.cover_image === undefined || isNullableString(value.cover_image))
  ) {
    return undefined;
  }

  return {
    id: value.id,
    title: value.title,
    cover_image: value.cover_image ?? null,
  };
}

function parseGenre(value: unknown): RecommendationGenre | null | undefined {
  if (value === null) return null;
  if (!isRecord(value) || !isPositiveInteger(value.id) || !isNonEmptyString(value.name)) {
    return undefined;
  }

  return { id: value.id, name: value.name };
}

function parseSong(value: unknown): RecommendationSong | null {
  if (!isRecord(value)) return null;

  const artist = parseArtist(value.artist);
  const album = parseAlbum(value.album);
  const genre = parseGenre(value.genre);

  if (
    !isPositiveInteger(value.id)
    || !isNonEmptyString(value.title)
    || !isNonNegativeNumber(value.duration)
    || !isPositiveInteger(value.track_number)
    || !isNonNegativeNumber(value.play_count)
    || !isNonEmptyString(value.stream_url)
    || !isNullableString(value.cover_image)
    || !artist
    || album === undefined
    || genre === undefined
  ) {
    return null;
  }

  return {
    id: value.id,
    title: value.title,
    duration: value.duration,
    track_number: value.track_number,
    play_count: value.play_count,
    stream_url: value.stream_url,
    cover_image: value.cover_image,
    artist,
    album,
    genre,
  };
}

function parseReason(value: unknown): RecommendationReason | null {
  if (!isRecord(value) || !isReasonCode(value.code) || !isNonEmptyString(value.label)) {
    return null;
  }

  return { code: value.code, label: value.label };
}

function parseItem(value: unknown): RecommendationItem | null {
  if (!isRecord(value)) return null;

  const song = parseSong(value.song);
  const reason = parseReason(value.reason);
  return song && reason ? { song, reason } : null;
}

function parseSection(value: unknown): RecommendationSection | null {
  if (
    !isRecord(value)
    || !isNonEmptyString(value.key)
    || !isNonEmptyString(value.title)
    || !(value.subtitle === null || typeof value.subtitle === "string")
    || !Array.isArray(value.items)
  ) {
    return null;
  }

  const items = value.items.map(parseItem);
  if (items.some((item) => item === null)) return null;

  return {
    key: value.key,
    title: value.title,
    subtitle: value.subtitle,
    items: items as RecommendationItem[],
  };
}

/**
 * Validate and copy recommendation data before it can enter client state.
 * Returning null makes malformed responses take the public popular fallback.
 */
export function parseHomeRecommendation(value: unknown): HomeRecommendationData | null {
  if (
    !isRecord(value)
    || !isNonEmptyString(value.request_id)
    || !isStrategy(value.strategy)
    || !isNonEmptyString(value.algorithm_version)
    || !isNonEmptyString(value.generated_at)
    || !Array.isArray(value.sections)
  ) {
    return null;
  }

  const sections = value.sections.map(parseSection);
  if (sections.some((section) => section === null)) return null;

  return {
    request_id: value.request_id,
    strategy: value.strategy,
    algorithm_version: value.algorithm_version,
    generated_at: value.generated_at,
    sections: sections as RecommendationSection[],
  };
}

/** Keep the first occurrence of every song so queue order remains stable. */
export function dedupeSongs<T extends { id: number }>(songs: readonly T[]): T[] {
  const seen = new Set<number>();
  return songs.filter((song) => {
    if (seen.has(song.id)) return false;
    seen.add(song.id);
    return true;
  });
}

export function hasSameSongOrder(
  first: readonly { id: number }[],
  second: readonly { id: number }[],
): boolean {
  return first.length === second.length
    && first.every((song, index) => song.id === second[index]?.id);
}

/**
 * Defensively removes empty sections and duplicate songs across the response,
 * preserving the backend's section and item ordering.
 */
export function normalizeRecommendationSections(
  sections: readonly RecommendationSection[],
): RecommendationSection[] {
  const seen = new Set<number>();

  return sections.flatMap((section) => {
    const items = section.items.filter((item) => {
      if (seen.has(item.song.id)) return false;
      seen.add(item.song.id);
      return true;
    });

    return items.length > 0 ? [{ ...section, items }] : [];
  });
}

export function recommendationSongToPlayerSong(
  song: RecommendationSong,
  resolveMedia: (path: string | null) => string | undefined = (path) => path ?? undefined,
): PlayerSong {
  return {
    id: song.id,
    title: song.title,
    duration: song.duration,
    track_number: song.track_number,
    play_count: song.play_count,
    stream_url: song.stream_url,
    cover_image: resolveMedia(song.cover_image),
    artist: { ...song.artist },
    album: song.album
      ? {
          id: song.album.id,
          title: song.album.title,
          cover_image: resolveMedia(song.album.cover_image),
        }
      : undefined,
    genre: song.genre ? { ...song.genre } : undefined,
  };
}

export function recommendationItemsToQueue(
  items: readonly RecommendationItem[],
  resolveMedia?: (path: string | null) => string | undefined,
): PlayerSong[] {
  return dedupeSongs(items.map((item) => item.song))
    .map((song) => recommendationSongToPlayerSong(song, resolveMedia));
}

export function isRecommendationIdentityCurrent(
  started: RecommendationIdentity,
  current: RecommendationIdentity | null,
): boolean {
  return current !== null
    && started.userId === current.userId
    && started.token === current.token;
}

export function selectRecommendationSource(input: {
  hasHydrated: boolean;
  isAuthenticated: boolean;
  requestStatus: "loading" | "success" | "error";
  sectionCount: number;
}): RecommendationSource {
  if (!input.hasHydrated || (input.isAuthenticated && input.requestStatus === "loading")) {
    return "loading";
  }

  if (!input.isAuthenticated || input.requestStatus === "error" || input.sectionCount === 0) {
    return "popular";
  }

  return "personalized";
}
