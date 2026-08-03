export interface PlaylistSummary {
  id: number;
  name: string;
  description: string | null;
  cover_image: string | null;
  is_public: boolean;
  songs_count?: number;
  created_at: string;
  updated_at: string;
}

export interface PlaylistSong {
  id: number;
  title: string;
  duration: number;
  track_number: number;
  play_count: number;
  stream_url: string;
  cover_image: string | null;
}

export interface PlaylistDetail extends PlaylistSummary {
  songs: PlaylistSong[];
}
