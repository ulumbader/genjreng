export interface UploadFileRules {
  max_mb: number;
  max_bytes: number;
  extensions: string[];
}

export interface UploadLimits {
  audio: UploadFileRules;
  cover: UploadFileRules;
}

export interface UploadGenre {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface UploadArtist {
  id: number;
  name: string;
  bio: string | null;
  image: string | null;
  created_at: string;
  updated_at: string;
}

export interface UploadAlbum {
  id: number;
  title: string;
  cover_image: string | null;
  release_date: string | null;
  artist: UploadArtist;
  genre: UploadGenre | null;
  songs_count: number;
  songs?: UploadSong[];
  next_track_number?: number;
  created_at: string;
  updated_at: string;
}

export interface UploadSong {
  id: number;
  title: string;
  duration: number;
  track_number: number;
  play_count: number;
  stream_url: string;
  cover_image: string | null;
  artist: UploadArtist;
  album: Pick<UploadAlbum, "id" | "title" | "cover_image">;
  genre: UploadGenre | null;
  created_at: string;
  updated_at: string;
}

export interface UploadDashboardData {
  artist: UploadArtist | null;
  stats: {
    albums_count: number;
    songs_count: number;
    total_play_count: number;
  };
  upload_limits: UploadLimits;
}

export type UploadQueueStatus =
  | "reading"
  | "ready"
  | "queued"
  | "uploading"
  | "success"
  | "failed"
  | "canceled";

export interface UploadProgressSnapshot {
  loaded: number;
  total: number;
  percent: number | null;
}

export type UploadValidationField =
  | "file"
  | "title"
  | "duration"
  | "album"
  | "genre"
  | "trackNumber"
  | "cover";

export type UploadValidationErrors = Partial<Record<UploadValidationField, string>>;

export interface UploadQueueItem<TResult = unknown> {
  id: string;
  file: File;
  title: string;
  duration: number | null;
  status: UploadQueueStatus;
  progress: UploadProgressSnapshot;
  error: string | null;
  validationErrors?: UploadValidationErrors;
  genreId?: number;
  trackNumber?: number;
  trackNumberSource?: "auto" | "manual";
  coverFile?: File;
  result?: TResult;
}
