export interface StudioArtist {
  id: number;
  name: string;
  bio: string | null;
  image: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudioStats {
  albums_count: number;
  songs_count: number;
  total_play_count: number;
}

export interface UploadLimit {
  max_mb: number;
  max_bytes: number;
  extensions: string[];
}

export interface StudioDashboardData {
  artist: StudioArtist | null;
  stats: StudioStats;
  upload_limits: {
    audio: UploadLimit;
    cover: UploadLimit;
  };
}

export interface StudioEntityRef {
  id: number;
  name: string;
}

export interface StudioAlbumRef {
  id: number;
  title: string;
}

export interface StudioAlbum {
  id: number;
  title: string;
  cover_image: string | null;
  release_date: string | null;
  artist: StudioEntityRef;
  genre: StudioEntityRef | null;
  songs_count: number;
  created_at: string;
  updated_at: string;
}

export interface StudioSong {
  id: number;
  title: string;
  cover_image: string | null;
  duration: number;
  track_number: number;
  play_count: number;
  stream_url: string;
  artist: StudioEntityRef;
  album: StudioAlbumRef | null;
  genre: StudioEntityRef | null;
  created_at: string;
  updated_at: string;
}

export interface StudioAlbumDetail extends StudioAlbum {
  songs: StudioSong[];
  next_track_number: number;
}
