/**
 * Admin CRUD entity types — based on API.md response shapes.
 */

export interface Genre {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface Artist {
  id: number;
  name: string;
  bio: string | null;
  image: string | null;
  created_at: string;
  updated_at: string;
}

export interface AlbumArtist {
  id: number;
  name: string;
}

export interface AlbumGenre {
  id: number;
  name: string;
}

export interface Album {
  id: number;
  title: string;
  cover_image: string | null;
  release_date: string | null;
  artist: AlbumArtist;
  genre: AlbumGenre | null;
  created_at: string;
  updated_at: string;
}

export interface SongArtist {
  id: number;
  name: string;
}

export interface SongAlbum {
  id: number;
  title: string;
}

export interface SongGenre {
  id: number;
  name: string;
}

export interface Song {
  id: number;
  title: string;
  cover_image: string | null;
  duration: number;
  track_number: number;
  play_count: number;
  stream_url: string;
  artist: SongArtist;
  album: SongAlbum | null;
  genre: SongGenre | null;
  created_at: string;
  updated_at: string;
}
