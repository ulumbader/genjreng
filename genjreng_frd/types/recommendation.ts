export const RECOMMENDATION_STRATEGIES = [
  "personalized",
  "sparse_profile",
  "cold_start",
  "popular_fallback",
] as const;

export type RecommendationStrategy = (typeof RECOMMENDATION_STRATEGIES)[number];

export const RECOMMENDATION_REASON_CODES = [
  "genre_affinity",
  "artist_affinity",
  "album_affinity",
  "liked_music",
  "playlist_affinity",
  "popular_now",
  "new_release",
  "discovery",
] as const;

export type RecommendationReasonCode = (typeof RECOMMENDATION_REASON_CODES)[number];

export interface RecommendationArtist {
  id: number;
  name: string;
}

export interface RecommendationAlbum {
  id: number;
  title: string;
  cover_image: string | null;
}

export interface RecommendationGenre {
  id: number;
  name: string;
}

/** Full, nullable-safe song shape returned by the recommendation endpoint. */
export interface RecommendationSong {
  id: number;
  title: string;
  duration: number;
  track_number: number;
  play_count: number;
  stream_url: string;
  cover_image: string | null;
  artist: RecommendationArtist;
  album: RecommendationAlbum | null;
  genre: RecommendationGenre | null;
}

export interface RecommendationReason {
  code: RecommendationReasonCode;
  label: string;
}

export interface RecommendationItem {
  song: RecommendationSong;
  reason: RecommendationReason;
}

export interface RecommendationSection {
  key: string;
  title: string;
  subtitle: string | null;
  items: RecommendationItem[];
}

export interface HomeRecommendationData {
  request_id: string;
  strategy: RecommendationStrategy;
  algorithm_version: string;
  generated_at: string;
  sections: RecommendationSection[];
}

export interface RecommendationIdentity {
  userId: number;
  token: string;
}

export type RecommendationFailureKind =
  | "malformed"
  | "network"
  | "rate_limit"
  | "server";
