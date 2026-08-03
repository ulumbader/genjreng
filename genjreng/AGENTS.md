# AGENTS.md — Genjreng Backend

Dokumen ini adalah **pakem utama** proyek. Semua AI agent (CLAUDE) WAJIB membaca dan mematuhi isi dokumen ini sebelum mengerjakan instruksi apa pun.

---

## 1. Tentang Proyek

**Genjreng** adalah backend REST API untuk platform streaming musik berbasis web, skala MVP terinspirasi dari Spotify. Backend melayani:

- Autentikasi & manajemen user (role: `user`, `admin`)
- Manajemen konten musik: genre, artist, album, song (CRUD oleh admin)
- Streaming audio via HTTP Range Request
- Playlist pribadi milik user
- Like/favorite lagu
- Riwayat pemutaran (play history)
- Pencarian lagu/album/artist

Frontend (Next.js) dikembangkan terpisah dan mengonsumsi API ini. Repo ini HANYA backend.

---

## 2. Environment (JANGAN DIUBAH TANPA IZIN EKSPLISIT)

| Item | Value |
|---|---|
| Laravel | v10.50.2 |
| PHP | v8.1.10 |
| Database | MySQL, nama db `genjreng` |
| DB user | `root` |
| DB password | *(kosong)* |
| Auth | Laravel Sanctum (token-based) |
| Base URL API | `/api/v1/` |

File `.env` harus mengarah ke konfigurasi di atas. Jangan mengganti driver DB, jangan mengganti nama database, jangan menambahkan user DB baru tanpa instruksi eksplisit.

---

## 3. Prinsip Kerja AI Agent (WAJIB DIPATUHI)

1. **Satu stage, satu tugas.** Kerjakan HANYA stage yang diinstruksikan pada prompt saat ini. Jangan mengerjakan stage lain meskipun terlihat "sekalian bisa" atau "related".
2. **Baca CHANGELOG.md dulu** sebelum memulai stage baru. Pahami apa yang sudah ada, jangan membuat ulang file/struktur yang sudah dibuat di stage sebelumnya.
3. **Update CHANGELOG.md setelah selesai** — wajib, mengikuti format di bagian 7. Tanpa update changelog, stage dianggap belum selesai.
4. **Jangan mengedit migration lama** yang sudah pernah dijalankan. Kalau perlu ubah struktur tabel, buat migration baru (`php artisan make:migration alter_..._table`).
5. **Jangan `migrate:fresh` / `migrate:refresh`** tanpa izin eksplisit di prompt — bisa menghapus data testing.
6. **Jangan install package baru** di luar yang disebutkan di prompt, kecuali dijelaskan alasannya dan dicatat di CHANGELOG.md.
7. **Ikuti konvensi kode** di bagian 4 dan format response di bagian 5 secara konsisten di semua stage.
8. Kalau instruksi prompt ambigu atau ada informasi yang kurang, **jangan menebak/asumsi besar sendiri** — buat implementasi paling minimal & aman, lalu catat asumsi tersebut di CHANGELOG.md bagian "Catatan".

---

## 4. Konvensi Kode

- **Controller**: resource controller di `app/Http/Controllers/Api/`, penamaan `{Model}Controller` (contoh: `SongController`, `PlaylistController`).
- **Validasi**: gunakan Form Request class di `app/Http/Requests/` (contoh: `StoreSongRequest`, `UpdateSongRequest`). Jangan validasi manual langsung di controller.
- **Transformasi response**: gunakan API Resource di `app/Http/Resources/` (contoh: `SongResource`, `AlbumResource`) untuk semua data yang dikembalikan ke client.
- **Route**: semua route API di `routes/api.php`, prefix `/api/v1/`, dikelompokkan per modul dengan `Route::prefix()` dan middleware yang sesuai.
- **Migration**: satu migration per tabel, urutan file mengikuti dependency foreign key (parent dulu baru child).
- **Model**: definisikan relasi Eloquent secara eksplisit (`hasMany`, `belongsTo`, `belongsToMany`) sesuai skema di bagian 6.
- **Penamaan**: tabel & kolom `snake_case`, class PHP `PascalCase`, variabel/method `camelCase`.

---

## 5. Format Response API

**Sukses:**
```json
{
  "success": true,
  "message": "Deskripsi singkat aksi yang berhasil",
  "data": { }
}
```

**Error:**
```json
{
  "success": false,
  "message": "Deskripsi error",
  "errors": { }
}
```

Gunakan HTTP status code yang sesuai (200, 201, 400, 401, 403, 404, 422, 500).

---

## 6. Referensi Skema Database (ringkas)

| Tabel | Field utama |
|---|---|
| `users` | id, name, email, password, avatar, role (enum: user/admin) |
| `artists` | id, name, bio, image |
| `genres` | id, name |
| `albums` | id, artist_id (FK), genre_id (FK), title, cover_image, release_date |
| `songs` | id, album_id (FK), artist_id (FK), genre_id (FK), title, file_path, duration, track_number, play_count |
| `playlists` | id, user_id (FK), name, description, cover_image, is_public |
| `playlist_song` | id, playlist_id (FK), song_id (FK), position, added_at |
| `likes` | id, user_id (FK), song_id (FK), created_at |
| `play_history` | id, user_id (FK), song_id (FK), played_at |

Detail tipe kolom lengkap ada di prompt Stage 2 (Migration).

---

## 7. Format Entry CHANGELOG.md

Setiap stage yang selesai WAJIB dicatat dengan format berikut, ditambahkan di **paling atas** (entry terbaru selalu di atas):

```
## [Stage X] - Judul Stage - YYYY-MM-DD
### Ditambahkan
- ...
### File yang dibuat/diubah
- ...
### Catatan
- ...
```

---

## 8. Role & Middleware

- Role tersedia: `user` (default saat register), `admin` (di-set manual/seeder).
- Middleware `admin` (custom, dibuat di Stage 4) diterapkan pada endpoint create/update/delete Genre, Artist, Album, Song.
- Endpoint read (list & detail) untuk Genre/Artist/Album/Song bersifat **publik**, tidak perlu login.
- Endpoint Playlist, Like, Play History, Profile WAJIB `auth:sanctum`.

---

## 9. Definition of Done per Stage

Sebuah stage dianggap selesai jika:
1. Semua file yang diminta dibuat/diubah sesuai instruksi.
2. Tidak ada error saat `php artisan migrate` / `php artisan route:list` (kalau relevan dengan stage).
3. CHANGELOG.md sudah diupdate.
4. Tidak ada kode dari stage lain yang ikut dikerjakan.
