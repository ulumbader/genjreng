"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { ArrowLeft, ChevronLeft, ChevronRight, Plus, Pencil, Trash2, Loader2 } from "lucide-react";
import Link from "next/link";
import GlassSurface from "@/components/GlassSurface";
import Modal from "@/components/Modal";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useRequireAdmin } from "@/lib/useRequireAdmin";
import { api, apiPaginated, ApiError } from "@/lib/api";
import { mediaUrl } from "@/lib/mediaUrl";
import type { Song, Album, Artist, Genre } from "@/types/admin";
import type { PaginationMeta } from "@/types/api";

function FieldError({ errors, field }: { errors: Record<string, string[]>; field: string }) {
  if (!errors[field]) return null;
  return <p className="mt-1 text-sm text-red-400">{errors[field][0]}</p>;
}

const inputClass =
  "w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 py-2 text-text-primary outline-none focus:border-accent-magenta/50 transition-colors";
const selectClass =
  "w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 py-2 text-text-primary outline-none focus:border-accent-magenta/50 transition-colors";

function formatDuration(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

interface AlbumSongInfo {
  id: number;
  title: string;
  track_number: number;
}

interface AlbumDetail extends Album {
  songs: AlbumSongInfo[];
}

function nextAvailableTrack(songs: AlbumSongInfo[], excludeSongId?: number): number {
  const used = new Set(
    songs
      .filter((song) => song.id !== excludeSongId)
      .map((song) => song.track_number),
  );
  let candidate = 1;
  while (used.has(candidate)) candidate++;
  return candidate;
}

function readAudioDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const audio = document.createElement("audio");
    const objectUrl = URL.createObjectURL(file);
    const cleanup = () => {
      audio.onloadedmetadata = null;
      audio.onerror = null;
      audio.removeAttribute("src");
      audio.load();
      URL.revokeObjectURL(objectUrl);
    };

    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      const seconds = Math.round(audio.duration);
      cleanup();
      if (!Number.isFinite(seconds) || seconds < 1) {
        reject(new Error("Durasi audio tidak valid."));
        return;
      }
      resolve(seconds);
    };
    audio.onerror = () => {
      cleanup();
      reject(new Error("Metadata durasi file audio tidak dapat dibaca."));
    };
    audio.src = objectUrl;
  });
}

export default function AdminSongsPage() {
  const { isAdmin } = useRequireAdmin();

  const [songs, setSongs] = useState<Song[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [genres, setGenres] = useState<Genre[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [meta, setMeta] = useState<PaginationMeta | null>(null);

  // Add form
  const [showAdd, setShowAdd] = useState(false);
  const [addTitle, setAddTitle] = useState("");
  const [addArtistId, setAddArtistId] = useState("");
  const [addAlbumId, setAddAlbumId] = useState("");
  const [addGenreId, setAddGenreId] = useState("");
  const [addDuration, setAddDuration] = useState("");
  const [addTrackNumber, setAddTrackNumber] = useState("");
  const [addFilePath, setAddFilePath] = useState<File | null>(null);
  const [addCoverImage, setAddCoverImage] = useState<File | null>(null);
  const [addAlbumSongs, setAddAlbumSongs] = useState<AlbumSongInfo[]>([]);
  const [addTrackInfoLoading, setAddTrackInfoLoading] = useState(false);
  const [addTrackInfoError, setAddTrackInfoError] = useState("");
  const [addDurationLoading, setAddDurationLoading] = useState(false);
  const [addLoading, setAddLoading] = useState(false);
  const [addErrors, setAddErrors] = useState<Record<string, string[]>>({});
  const [addMsg, setAddMsg] = useState("");

  // Edit modal
  const [editSong, setEditSong] = useState<Song | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editArtistId, setEditArtistId] = useState("");
  const [editAlbumId, setEditAlbumId] = useState("");
  const [editGenreId, setEditGenreId] = useState("");
  const [editDuration, setEditDuration] = useState("");
  const [editTrackNumber, setEditTrackNumber] = useState("");
  const [editFilePath, setEditFilePath] = useState<File | null>(null);
  const [editCoverImage, setEditCoverImage] = useState<File | null>(null);
  const [editAlbumSongs, setEditAlbumSongs] = useState<AlbumSongInfo[]>([]);
  const [editTrackInfoLoading, setEditTrackInfoLoading] = useState(false);
  const [editTrackInfoError, setEditTrackInfoError] = useState("");
  const [editDurationLoading, setEditDurationLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [editErrors, setEditErrors] = useState<Record<string, string[]>>({});

  const [deleteLoading, setDeleteLoading] = useState<number | null>(null);
  const [deleteSong, setDeleteSong] = useState<Song | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const addAlbumRequest = useRef("");
  const editAlbumRequest = useRef("");
  const addAudioRequest = useRef<File | null>(null);
  const editAudioRequest = useRef<File | null>(null);

  const fetchData = useCallback(async (pageToLoad: number) => {
    setLoading(true);
    setError("");
    try {
      const [songsResponse, albumsData, artistsData, genresData] = await Promise.all([
        apiPaginated<Song[]>(`/songs?page=${pageToLoad}`, { noAuth: true }),
        api<Album[]>("/albums", { noAuth: true }),
        api<Artist[]>("/artists", { noAuth: true }),
        api<Genre[]>("/genres", { noAuth: true }),
      ]);
      setSongs(songsResponse.data);
      setMeta(songsResponse.meta);
      setAlbums(albumsData);
      setArtists(artistsData);
      setGenres(genresData);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Gagal memuat data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) void fetchData(page);
  }, [isAdmin, page, fetchData]);

  const loadAlbumSongs = async (albumId: string): Promise<AlbumSongInfo[]> => {
    if (!albumId) return [];
    const album = await api<AlbumDetail>(`/albums/${albumId}`, { noAuth: true });
    return album.songs ?? [];
  };

  const handleAddAlbumChange = async (albumId: string) => {
    setAddAlbumId(albumId);
    setAddAlbumSongs([]);
    setAddTrackNumber("");
    setAddTrackInfoError("");
    addAlbumRequest.current = albumId;
    if (!albumId) return;

    setAddTrackInfoLoading(true);
    try {
      const songs = await loadAlbumSongs(albumId);
      if (addAlbumRequest.current !== albumId) return;
      setAddAlbumSongs(songs);
      setAddTrackNumber(String(nextAvailableTrack(songs)));
    } catch (error) {
      if (addAlbumRequest.current === albumId) {
        setAddTrackInfoError(error instanceof ApiError ? error.message : "Nomor track album gagal dimuat.");
      }
    } finally {
      if (addAlbumRequest.current === albumId) setAddTrackInfoLoading(false);
    }
  };

  const handleEditAlbumChange = async (albumId: string, songId: number) => {
    setEditAlbumId(albumId);
    setEditAlbumSongs([]);
    setEditTrackNumber("");
    setEditTrackInfoError("");
    editAlbumRequest.current = albumId;
    if (!albumId) return;

    setEditTrackInfoLoading(true);
    try {
      const songs = await loadAlbumSongs(albumId);
      if (editAlbumRequest.current !== albumId) return;
      setEditAlbumSongs(songs);
      setEditTrackNumber(String(nextAvailableTrack(songs, songId)));
    } catch (error) {
      if (editAlbumRequest.current === albumId) {
        setEditTrackInfoError(error instanceof ApiError ? error.message : "Nomor track album gagal dimuat.");
      }
    } finally {
      if (editAlbumRequest.current === albumId) setEditTrackInfoLoading(false);
    }
  };

  const handleAddAudioChange = async (file: File | null) => {
    addAudioRequest.current = file;
    setAddFilePath(file);
    if (!file) {
      setAddDuration("");
      return;
    }
    setAddDuration("");
    setAddDurationLoading(true);
    setAddErrors((current) => {
      const next = { ...current };
      delete next.duration;
      return next;
    });
    try {
      const duration = await readAudioDuration(file);
      if (addAudioRequest.current === file) setAddDuration(String(duration));
    } catch (error) {
      if (addAudioRequest.current === file) {
        setAddErrors((current) => ({
          ...current,
          duration: [error instanceof Error ? error.message : "Durasi audio gagal dibaca."],
        }));
      }
    } finally {
      if (addAudioRequest.current === file) setAddDurationLoading(false);
    }
  };

  const handleEditAudioChange = async (file: File | null) => {
    editAudioRequest.current = file;
    setEditFilePath(file);
    if (!file) return;
    setEditDuration("");
    setEditDurationLoading(true);
    setEditErrors((current) => {
      const next = { ...current };
      delete next.duration;
      return next;
    });
    try {
      const duration = await readAudioDuration(file);
      if (editAudioRequest.current === file) setEditDuration(String(duration));
    } catch (error) {
      if (editAudioRequest.current === file) {
        setEditErrors((current) => ({
          ...current,
          duration: [error instanceof Error ? error.message : "Durasi audio gagal dibaca."],
        }));
      }
    } finally {
      if (editAudioRequest.current === file) setEditDurationLoading(false);
    }
  };

  const resetAdd = () => {
    setAddTitle(""); setAddArtistId(""); setAddAlbumId(""); setAddGenreId("");
    setAddDuration(""); setAddTrackNumber(""); setAddFilePath(null); setAddCoverImage(null);
    setAddAlbumSongs([]); setAddTrackInfoError(""); setAddTrackInfoLoading(false); setAddDurationLoading(false);
    addAudioRequest.current = null;
    setAddErrors({}); setAddMsg(""); setShowAdd(false);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddErrors({}); setAddMsg("");
    const ce: Record<string, string[]> = {};
    if (!addTitle.trim()) ce.title = ["Judul lagu wajib diisi."];
    if (!addArtistId) ce.artist_id = ["Artist wajib dipilih."];
    if (!addAlbumId) ce.album_id = ["Album wajib dipilih."];
    if (!addDuration) ce.duration = ["Durasi wajib diisi."];
    if (!addTrackNumber) ce.track_number = ["Track number wajib diisi."];
    if (addAlbumSongs.some((song) => song.track_number === Number(addTrackNumber))) {
      ce.track_number = ["Track number tersebut sudah digunakan pada album yang dipilih."];
    }
    if (!addFilePath) ce.file_path = ["File audio wajib dipilih."];
    if (Object.keys(ce).length > 0) { setAddErrors(ce); return; }

    const fd = new FormData();
    fd.append("title", addTitle.trim());
    fd.append("artist_id", addArtistId);
    fd.append("album_id", addAlbumId);
    fd.append("genre_id", addGenreId);
    fd.append("duration", addDuration);
    fd.append("track_number", addTrackNumber);
    if (addFilePath) fd.append("file_path", addFilePath);
    if (addCoverImage) fd.append("cover_image", addCoverImage);

    setAddLoading(true);
    try {
      await api<Song>("/songs", { method: "POST", formData: fd });
      resetAdd();
      setAddMsg("Lagu berhasil ditambahkan.");
      if (page === 1) void fetchData(1);
      else setPage(1);
    } catch (e) {
      if (e instanceof ApiError) {
        if (Object.keys(e.errors).length > 0) setAddErrors(e.errors);
        else setAddMsg(e.message);
      } else { setAddMsg("Terjadi kesalahan."); }
    } finally { setAddLoading(false); }
  };

  const openEdit = (s: Song) => {
    const albumId = s.album ? String(s.album.id) : "";
    setEditSong(s);
    setEditTitle(s.title);
    setEditArtistId(String(s.artist.id));
    setEditAlbumId(albumId);
    setEditGenreId(s.genre ? String(s.genre.id) : "");
    setEditDuration(String(s.duration));
    setEditTrackNumber(String(s.track_number));
    setEditFilePath(null);
    setEditCoverImage(null);
    editAudioRequest.current = null;
    setEditErrors({});
    setEditAlbumSongs([]);
    setEditTrackInfoError("");
    editAlbumRequest.current = albumId;
    if (!albumId) {
      setEditTrackInfoLoading(false);
      return;
    }
    setEditTrackInfoLoading(true);
    void loadAlbumSongs(albumId)
      .then((songs) => {
        if (editAlbumRequest.current === albumId) setEditAlbumSongs(songs);
      })
      .catch((error) => {
        if (editAlbumRequest.current === albumId) {
          setEditTrackInfoError(error instanceof ApiError ? error.message : "Nomor track album gagal dimuat.");
        }
      })
      .finally(() => {
        if (editAlbumRequest.current === albumId) setEditTrackInfoLoading(false);
      });
  };

  const handleEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSong) return;
    setEditErrors({});
    const ce: Record<string, string[]> = {};
    if (!editTitle.trim()) ce.title = ["Judul lagu wajib diisi."];
    if (!editArtistId) ce.artist_id = ["Artist wajib dipilih."];
    if (!editAlbumId) ce.album_id = ["Album wajib dipilih."];
    if (!editDuration) ce.duration = ["Durasi wajib diisi."];
    if (!editTrackNumber) ce.track_number = ["Track number wajib diisi."];
    if (editAlbumSongs.some((song) => song.id !== editSong.id && song.track_number === Number(editTrackNumber))) {
      ce.track_number = ["Track number tersebut sudah digunakan pada album yang dipilih."];
    }
    if (Object.keys(ce).length > 0) { setEditErrors(ce); return; }

    const fd = new FormData();
    fd.append("title", editTitle.trim());
    fd.append("artist_id", editArtistId);
    fd.append("album_id", editAlbumId);
    fd.append("genre_id", editGenreId);
    fd.append("duration", editDuration);
    fd.append("track_number", editTrackNumber);
    if (editFilePath) fd.append("file_path", editFilePath);
    if (editCoverImage) fd.append("cover_image", editCoverImage);
    fd.append("_method", "PUT");

    setEditLoading(true);
    try {
      await api<Song>(`/songs/${editSong.id}`, { method: "POST", formData: fd });
      setEditSong(null);
      void fetchData(page);
    } catch (e) {
      if (e instanceof ApiError && Object.keys(e.errors).length > 0) setEditErrors(e.errors);
    } finally { setEditLoading(false); }
  };

  const handleDelete = async () => {
    if (!deleteSong) return;
    setDeleteLoading(deleteSong.id);
    setDeleteError("");
    try {
      await api(`/songs/${deleteSong.id}`, { method: "DELETE" });
      setDeleteSong(null);
      if (songs.length === 1 && page > 1) setPage((current) => current - 1);
      setSongs(prev => prev.filter(s => s.id !== deleteSong.id));
    } catch (e) {
      setDeleteError(e instanceof ApiError ? e.message : "Gagal menghapus lagu.");
    } finally { setDeleteLoading(null); }
  };

  if (!isAdmin) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-text-secondary">Memeriksa akses…</p>
      </div>
    );
  }

  const songFormFields = (
    prefix: "add" | "edit",
    title: string, setTitle: (v: string) => void,
    artistId: string, setArtistId: (v: string) => void,
    albumId: string, onAlbumChange: (v: string) => void | Promise<void>,
    genreId: string, setGenreId: (v: string) => void,
    duration: string,
    trackNumber: string, setTrackNumber: (v: string) => void,
    onFileChange: (f: File | null) => void | Promise<void>,
    setCover: (f: File | null) => void,
    errors: Record<string, string[]>,
    existingCover?: string | null,
    albumSongs: AlbumSongInfo[] = [],
    trackInfoLoading = false,
    trackInfoError = "",
    durationLoading = false,
    excludeSongId?: number,
  ) => (
    <>
      <div>
        <label className="block text-sm text-text-secondary mb-1">Judul *</label>
        <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} placeholder="Judul lagu" />
        <FieldError errors={errors} field="title" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm text-text-secondary mb-1">Artist *</label>
          <select value={artistId} onChange={(e) => setArtistId(e.target.value)} className={selectClass}>
            <option value="">— Pilih —</option>
            {artists.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <FieldError errors={errors} field="artist_id" />
        </div>
        <div>
          <label className="block text-sm text-text-secondary mb-1">Album *</label>
          <select value={albumId} onChange={(e) => void onAlbumChange(e.target.value)} className={selectClass}>
            <option value="">— Pilih —</option>
            {albums.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
          </select>
          <FieldError errors={errors} field="album_id" />
        </div>
        <div>
          <label className="block text-sm text-text-secondary mb-1">Genre (opsional)</label>
          <select value={genreId} onChange={(e) => setGenreId(e.target.value)} className={selectClass}>
            <option value="">Tanpa genre</option>
            {genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
          <FieldError errors={errors} field="genre_id" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm text-text-secondary mb-1">Durasi (detik) *</label>
          <input type="number" min="1" value={duration} readOnly className={`${inputClass} cursor-not-allowed opacity-80`} placeholder={durationLoading ? "Membaca metadata..." : "Pilih file audio"} />
          <p className="mt-1 text-xs text-text-secondary">{durationLoading ? "Membaca durasi file audio..." : "Terisi otomatis dari file audio."}</p>
          <FieldError errors={errors} field="duration" />
        </div>
        <div>
          <label className="block text-sm text-text-secondary mb-1">Track Number *</label>
          <input type="number" min="1" value={trackNumber} onChange={(e) => setTrackNumber(e.target.value)} className={inputClass} placeholder="1" />
          {albumId && (
            <p className="mt-1 text-xs text-text-secondary">
              {trackInfoLoading
                ? "Memuat nomor track album..."
                : trackInfoError
                  ? trackInfoError
                  : albumSongs.filter((song) => song.id !== excludeSongId).length
                    ? `Terpakai: ${albumSongs.filter((song) => song.id !== excludeSongId).sort((a, b) => a.track_number - b.track_number).map((song) => `${song.track_number} (${song.title})`).join(", ")}`
                    : "Belum ada nomor track yang digunakan pada album ini."}
            </p>
          )}
          <FieldError errors={errors} field="track_number" />
        </div>
      </div>
      <div>
        <label className="block text-sm text-text-secondary mb-1">
          File Audio {prefix === "edit" ? "(kosongkan jika tidak diubah)" : "*"}
        </label>
        <input type="file" accept="audio/*,.mp3,.wav,.ogg,.flac,.m4a,.aac,.wma,.aiff,.aif,.opus,.webm,.ape,.dsf,.dff,.wv" onChange={(e) => void onFileChange(e.target.files?.[0] ?? null)}
          className="w-full text-sm text-text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-bg-elevated file:px-3 file:py-1.5 file:text-text-primary file:cursor-pointer" />
        <FieldError errors={errors} field="file_path" />
      </div>
      <div>
        <label className="block text-sm text-text-secondary mb-1">
          Cover Lagu {prefix === "edit" ? "(kosongkan jika tidak diubah)" : "(opsional)"}
        </label>
        {existingCover && (
          <img
            src={mediaUrl(existingCover)}
            alt="Cover lagu saat ini"
            className="mb-3 h-24 w-24 rounded-lg border border-border-subtle object-cover"
          />
        )}
        <input type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={(e) => setCover(e.target.files?.[0] ?? null)}
          className="w-full text-sm text-text-secondary file:mr-3 file:rounded-lg file:border-0 file:bg-bg-elevated file:px-3 file:py-1.5 file:text-text-primary file:cursor-pointer" />
        <p className="mt-1 text-xs text-text-secondary">JPEG, PNG, GIF, atau WebP. Maksimal 2 MB.</p>
        <FieldError errors={errors} field="cover_image" />
      </div>
    </>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link href="/admin" className="rounded-lg p-2 text-text-secondary hover:bg-bg-elevated hover:text-text-primary transition-colors">
            <ArrowLeft size={20} />
          </Link>
          <h1 className="font-display text-2xl font-bold">Kelola Lagu</h1>
        </div>
        <button onClick={() => setShowAdd(!showAdd)}
          className="flex items-center gap-2 rounded-lg bg-accent-magenta px-4 py-2 font-semibold text-white transition-opacity hover:opacity-90">
          <Plus size={16} /> Tambah
        </button>
      </div>

      {/* Add form */}
      {showAdd && (
        <GlassSurface className="rounded-xl p-5 mb-6">
          <h2 className="font-display text-lg font-semibold mb-3">Tambah Lagu</h2>
          <form onSubmit={handleAdd} className="space-y-4">
            {songFormFields("add", addTitle, setAddTitle, addArtistId, setAddArtistId, addAlbumId, handleAddAlbumChange, addGenreId, setAddGenreId, addDuration, addTrackNumber, setAddTrackNumber, handleAddAudioChange, setAddCoverImage, addErrors, null, addAlbumSongs, addTrackInfoLoading, addTrackInfoError, addDurationLoading)}
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={addLoading || addDurationLoading || addTrackInfoLoading}
                className="flex items-center gap-2 rounded-lg bg-accent-magenta px-4 py-2 font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50">
                {addLoading ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Tambah
              </button>
              <button type="button" onClick={resetAdd}
                className="rounded-lg px-4 py-2 text-text-secondary hover:text-text-primary transition-colors">Batal</button>
            </div>
            {addMsg && !Object.keys(addErrors).length && <p className="text-sm text-green-400">{addMsg}</p>}
          </form>
        </GlassSurface>
      )}

      {/* Table */}
      <GlassSurface className="rounded-xl overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 size={24} className="animate-spin text-text-secondary" />
          </div>
        ) : error ? (
          <div className="p-5 text-center text-red-400">{error}</div>
        ) : songs.length === 0 ? (
          <div className="p-5 text-center text-text-secondary">Belum ada lagu.</div>
        ) : (
          <div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-border-subtle text-text-secondary text-sm">
                    <th className="px-4 py-3 font-medium">ID</th>
                    <th className="px-4 py-3 font-medium">Cover</th>
                    <th className="px-4 py-3 font-medium">#</th>
                    <th className="px-4 py-3 font-medium">Judul</th>
                    <th className="px-4 py-3 font-medium">Artist</th>
                    <th className="px-4 py-3 font-medium">Album</th>
                    <th className="px-4 py-3 font-medium">Genre</th>
                    <th className="px-4 py-3 font-medium">Durasi</th>
                    <th className="px-4 py-3 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {songs.map((song) => (
                    <tr key={song.id} className="border-b border-border-subtle/50 last:border-0 hover:bg-bg-elevated/50 transition-colors">
                      <td className="px-4 py-3 font-mono text-sm text-text-secondary">{song.id}</td>
                      <td className="px-4 py-3">
                        {song.cover_image ? (
                          <img src={mediaUrl(song.cover_image)} alt={song.title} className="h-10 w-10 rounded object-cover" />
                        ) : (
                          <div className="h-10 w-10 rounded border border-border-subtle bg-bg-elevated" />
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-sm text-text-secondary">{song.track_number}</td>
                      <td className="px-4 py-3 text-text-primary font-medium">{song.title}</td>
                      <td className="px-4 py-3 text-text-secondary text-sm">{song.artist.name}</td>
                      <td className="px-4 py-3 text-text-secondary text-sm">{song.album?.title ?? "Tanpa album"}</td>
                      <td className="px-4 py-3 text-text-secondary text-sm">{song.genre?.name ?? "—"}</td>
                      <td className="px-4 py-3 font-mono text-sm text-text-secondary">{formatDuration(song.duration)}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openEdit(song)}
                            className="rounded-lg p-1.5 text-text-secondary hover:bg-bg-elevated hover:text-text-primary transition-colors" title="Edit">
                            <Pencil size={16} />
                          </button>
                          <button
                            onClick={() => {
                              setDeleteError("");
                              setDeleteSong(song);
                            }}
                            disabled={deleteLoading === song.id}
                            className="rounded-lg p-1.5 text-red-400 hover:bg-red-400/10 transition-colors disabled:opacity-50"
                            title="Hapus"
                            aria-label={`Hapus lagu ${song.title}`}
                          >
                            {deleteLoading === song.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {meta && (
              <div className="flex flex-col gap-3 border-t border-border-subtle px-4 py-3 text-sm text-text-secondary sm:flex-row sm:items-center sm:justify-between">
                <p>
                  Menampilkan {(meta.current_page - 1) * meta.per_page + 1}–{Math.min(meta.current_page * meta.per_page, meta.total)} dari {meta.total} lagu
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage((current) => Math.max(1, current - 1))}
                    disabled={meta.current_page <= 1 || loading}
                    className="flex items-center gap-1 rounded-lg border border-border-subtle px-3 py-1.5 text-text-primary hover:bg-bg-elevated disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <ChevronLeft size={15} /> Sebelumnya
                  </button>
                  <span className="font-mono text-xs tabular-nums">
                    {meta.current_page} / {meta.last_page}
                  </span>
                  <button
                    type="button"
                    onClick={() => setPage((current) => Math.min(meta.last_page, current + 1))}
                    disabled={meta.current_page >= meta.last_page || loading}
                    className="flex items-center gap-1 rounded-lg border border-border-subtle px-3 py-1.5 text-text-primary hover:bg-bg-elevated disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Berikutnya <ChevronRight size={15} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </GlassSurface>

      {/* Edit modal */}
      {editSong && (
        <Modal title="Edit Lagu" onClose={() => setEditSong(null)}>
          <form onSubmit={handleEdit} className="space-y-4">
            {songFormFields("edit", editTitle, setEditTitle, editArtistId, setEditArtistId, editAlbumId, (albumId) => handleEditAlbumChange(albumId, editSong.id), editGenreId, setEditGenreId, editDuration, editTrackNumber, setEditTrackNumber, handleEditAudioChange, setEditCoverImage, editErrors, editSong.cover_image, editAlbumSongs, editTrackInfoLoading, editTrackInfoError, editDurationLoading, editSong.id)}
            <div className="flex gap-3 pt-2">
              <button type="submit" disabled={editLoading || editDurationLoading || editTrackInfoLoading}
                className="flex items-center gap-2 rounded-lg bg-accent-magenta px-4 py-2 font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50">
                {editLoading ? <Loader2 size={16} className="animate-spin" /> : null} Simpan
              </button>
              <button type="button" onClick={() => setEditSong(null)}
                className="rounded-lg px-4 py-2 text-text-secondary hover:text-text-primary transition-colors">Batal</button>
            </div>
          </form>
        </Modal>
      )}

      {deleteSong && (
        <ConfirmDialog
          title="Hapus lagu"
          description={`Hapus lagu “${deleteSong.title}”? File dan data lagu ini akan dihapus secara permanen.`}
          confirmLabel="Hapus lagu"
          onConfirm={handleDelete}
          onClose={() => {
            setDeleteError("");
            setDeleteSong(null);
          }}
          busy={deleteLoading === deleteSong.id}
          error={deleteError}
        />
      )}
    </div>
  );
}
