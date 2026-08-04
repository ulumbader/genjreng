export interface AdminUserArtist {
  id: number;
  name: string;
  bio: string | null;
  image: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  avatar: string | null;
  role: "user" | "admin";
  is_active: boolean;
  artist: AdminUserArtist | null;
  albums_count: number;
  songs_count: number;
  created_at: string;
  updated_at: string;
}

export interface AvailableArtist extends AdminUserArtist {
  albums_count: number;
  songs_count: number;
}

export interface AdminUserDetailData {
  user: AdminUser;
  available_artists: AvailableArtist[];
}
