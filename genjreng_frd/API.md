# API.md

## Ringkasan

- Base URL: `/api/v1`
- Header auth untuk endpoint privat: `Authorization: Bearer {token}`
- Endpoint upload file memakai `multipart/form-data`
- Semua endpoint mengembalikan wrapper JSON `success`, `message`, dan `data` atau `errors`
- Relasi nullable dikirim sebagai `null`, termasuk `album.genre`, `song.genre`, dan `song.album`
- Pengecualian: `GET /api/v1/songs/{song}/stream` mengembalikan binary audio saat sukses, dan JSON saat error
- Contoh response di bawah ini dipersingkat agar fokus ke shape data yang dipakai frontend

### Format sukses

```json
{
  "success": true,
  "message": "Deskripsi singkat aksi yang berhasil",
  "data": {}
}
```

### Format error

```json
{
  "success": false,
  "message": "Deskripsi error",
  "errors": {}
}
```

## Auth

Semua objek user pada response auth memuat `is_active` dan `artist`. Untuk role
`user`, label yang ditampilkan frontend adalah **Artist**. Register membuat User
dan profil Artist dalam satu transaction. Semua endpoint privat menolak token
milik user nonaktif dengan status `403`.

### POST /api/v1/auth/register
- Auth: Tidak
- Body:
```json
{
  "name": "Budi",
  "email": "budi@example.com",
  "password": "password",
  "password_confirmation": "password"
}
```
- Response `201`:
```json
{
  "success": true,
  "message": "Registrasi berhasil.",
  "data": {
    "user": {
      "id": 1,
      "name": "Budi",
      "email": "budi@example.com",
      "role": "user",
      "is_active": true,
      "artist": {
        "id": 13,
        "name": "Budi",
        "bio": null,
        "image": null
      }
    },
    "token": "1|plain-text-token"
  }
}
```

### POST /api/v1/auth/login
- Auth: Tidak
- Body:
```json
{
  "email": "admin@genjreng.test",
  "password": "password"
}
```
- Response `200`:
```json
{
  "success": true,
  "message": "Login berhasil.",
  "data": {
    "user": {
      "id": 1,
      "name": "Admin",
      "email": "admin@genjreng.test",
      "role": "admin",
      "is_active": true,
      "artist": null
    },
    "token": "2|plain-text-token"
  }
}
```
- Response user nonaktif `403`: message `Akun telah dinonaktifkan.`

### POST /api/v1/auth/logout
- Auth: Ya
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Logout berhasil.",
  "data": null
}
```

### GET /api/v1/auth/me
- Auth: Ya
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Data user berhasil diambil.",
  "data": {
    "id": 1,
    "name": "Admin",
    "email": "admin@genjreng.test",
    "avatar": null,
    "role": "admin",
    "is_active": true,
    "artist": null,
    "created_at": "2026-07-09T10:00:00.000000Z",
    "updated_at": "2026-07-09T10:00:00.000000Z"
  }
}
```

## Home Recommendations

### GET /api/v1/recommendations/home

- Auth: Ya (`auth:sanctum`, akun aktif; dapat dipakai user maupun admin).
- Rate limit: 60 request per menit mengikuti limiter API per user/IP.
- Query/body: tidak memerlukan input. `user_id` dari client tidak dipercaya dan
  tidak memengaruhi hasil; identitas selalu berasal dari bearer token.
- Algorithm version: `hybrid-content-v1`.
- Cache: terpisah per user selama 600 detik. Toggle like, tambah/hapus lagu
  playlist, hapus playlist, dan pencatatan qualified play menginvalidasi cache
  user terkait. Reorder playlist tidak mengubah taste profile.

Nilai `strategy`:

- `personalized`: sedikitnya lima lagu berbeda memberi sinyal.
- `sparse_profile`: satu sampai empat lagu berbeda memberi sinyal.
- `cold_start`: user belum memiliki sinyal.
- `popular_fallback`: feature flag dimatikan.

Section key yang stabil:

- `for_you`
- `because_you_like`
- `discovery`
- `popular`

Reason code yang dapat dikirim:

- `genre_affinity`
- `artist_affinity`
- `album_affinity`
- `liked_music`
- `playlist_affinity`
- `popular_now`
- `new_release`
- `discovery`

- Response `200`:
```json
{
  "success": true,
  "message": "Rekomendasi beranda berhasil diambil.",
  "data": {
    "request_id": "8c40e8bc-0cf8-4ed3-a624-7859b765e6ee",
    "strategy": "personalized",
    "algorithm_version": "hybrid-content-v1",
    "generated_at": "2026-08-04T08:00:00.000000Z",
    "sections": [
      {
        "key": "for_you",
        "title": "Dibuat Untukmu",
        "subtitle": "Pilihan berdasarkan musik yang kamu dengarkan.",
        "items": [
          {
            "song": {
              "id": 12,
              "title": "Contoh Lagu",
              "duration": 240,
              "track_number": 1,
              "play_count": 14,
              "stream_url": "http://localhost:8001/api/v1/songs/12/stream",
              "cover_image": null,
              "artist": {
                "id": 3,
                "name": "Contoh Artist",
                "bio": null,
                "image": null,
                "created_at": "2026-08-01T08:00:00.000000Z",
                "updated_at": "2026-08-01T08:00:00.000000Z"
              },
              "album": null,
              "genre": {
                "id": 2,
                "name": "Indie",
                "created_at": "2026-08-01T08:00:00.000000Z",
                "updated_at": "2026-08-01T08:00:00.000000Z"
              },
              "created_at": "2026-08-01T08:00:00.000000Z",
              "updated_at": "2026-08-01T08:00:00.000000Z"
            },
            "reason": {
              "code": "genre_affinity",
              "label": "Karena kamu sering mendengarkan Indie."
            }
          }
        ]
      }
    ]
  }
}
```

Catatan response:

- Song memakai shape lengkap `SongResource`; `album`, `genre`, dan
  `cover_image` tetap nullable-safe. `duration` dan `track_number` berupa angka.
- `subtitle` dan label reason selalu string.
- Score internal, taste profile, token, email, dan riwayat mentah tidak dikirim.
- `request_id` baru dibuat per request, termasuk pada cache hit. `generated_at`
  menunjukkan waktu payload dihitung dan dapat tetap sama pada cache hit.
- Cold-start dan feature flag off tetap response `200`, bukan error.
- Guest menerima `401`, akun nonaktif `403`, dan request ke-61 dalam satu menit
  menerima `429` dengan wrapper error API standar.

Konfigurasi `.env`:

```dotenv
RECOMMENDATIONS_ENABLED=true
RECOMMENDATIONS_ALGORITHM_VERSION=hybrid-content-v1
RECOMMENDATIONS_CACHE_TTL=600
RECOMMENDATIONS_EXPLORATION_TIMEZONE=Asia/Jakarta
RECOMMENDATIONS_HISTORY_MAX_SONGS=500
```

Untuk mematikan personalisasi tanpa rollback kode, ubah
`RECOMMENDATIONS_ENABLED=false`, lalu muat ulang konfigurasi/proses Laravel.
Endpoint tetap tersedia dan mengembalikan `strategy=popular_fallback` dengan
kontrak response yang sama.

`RECOMMENDATIONS_HISTORY_MAX_SONGS` membatasi profil pada lagu berbeda yang
paling baru diputar (default 500). Sinyal play untuk lagu-lagu tersebut
diagregasi di database dengan time decay dan repeat cap yang sama, sehingga
jumlah row history yang dimuat ke aplikasi tetap terbatas.

Pada localhost yang pernah menjalankan config cache, jalankan:

```bash
php artisan config:clear
```

## Artist Studio

- Auth: Ya (`role=user`, akun aktif, dan mempunyai profil Artist untuk endpoint katalog).
- Semua query Studio dibatasi ke Artist yang terhubung dengan user login.
- `artist_id` dari client selalu ditolak. Backend menentukan ownership dari token.
- User legacy yang belum mempunyai Artist menerima `409` pada endpoint katalog dan
  harus menyimpan `/studio/profile` terlebih dahulu.
- Daftar album/song memakai pagination flat: array berada di `data`, sedangkan
  `current_page`, `last_page`, `per_page`, dan `total` berada di `meta`.

### GET /api/v1/studio/dashboard

- Response `200`:
```json
{
  "success": true,
  "message": "Dashboard Artist Studio berhasil diambil.",
  "data": {
    "artist": { "id": 13, "name": "Budi", "bio": null, "image": null },
    "stats": {
      "albums_count": 2,
      "songs_count": 8,
      "total_play_count": 120
    },
    "upload_limits": {
      "audio": {
        "max_mb": 100,
        "max_bytes": 104857600,
        "extensions": ["mp3", "wav", "ogg"]
      },
      "cover": {
        "max_mb": 2,
        "max_bytes": 2097152,
        "extensions": ["jpg", "jpeg", "png", "gif", "webp"]
      }
    }
  }
}
```

### GET /api/v1/studio/profile

- Response `200`: `data` berisi resource Artist, atau `null` untuk user legacy yang
  belum terhubung.

### PATCH /api/v1/studio/profile

- Content-Type: `multipart/form-data` bila mengunggah gambar.
- Untuk multipart, kirim request `POST` dengan field `_method=PATCH`.
- Body opsional: `name`, `bio`, `image` (maksimum 2 MB).
- Endpoint bersifat upsert. Jika profil belum ada dan `name` tidak dikirim, nama
  user login menjadi nilai awal.
- Response `200`: resource Artist yang tersimpan.

### GET /api/v1/studio/albums

- Query opsional: `search`, `page`, `per_page` (maksimum 100).
- Response `200`: daftar album milik Artist login dan `meta` pagination.

### POST /api/v1/studio/albums

- Content-Type: `multipart/form-data`.
- Body: `title` wajib; `genre_id`, `release_date`, dan `cover_image` opsional.
- Cover yang didukung: JPG, JPEG, PNG, GIF, WebP; maksimum 2 MB.
- Response `201`: resource album.

### GET /api/v1/studio/albums/{album}

- Response `200`: album milik Artist, daftar `songs`, `songs_count`, dan
  `next_track_number` (nomor kosong terendah, mulai dari 1).
- Response `403`: album dimiliki Artist lain.

### PATCH /api/v1/studio/albums/{album}

- Body parsial: `title`, `genre_id`, `release_date`, `cover_image`.
- Untuk file multipart, kirim request `POST` dengan field `_method=PATCH`.
- Response `200`: resource album yang diperbarui.

### DELETE /api/v1/studio/albums/{album}

- Response `200`: album kosong berhasil dihapus.
- Response `409`: album masih memiliki lagu dan tidak dihapus.

### GET /api/v1/studio/songs

- Query opsional: `search`, `album_id`, `page`, `per_page` (maksimum 100).
- Response `200`: daftar lagu milik Artist login dan `meta` pagination.

### POST /api/v1/studio/songs

- Content-Type: `multipart/form-data`.
- Field umum wajib: `mode`, `title`, `file_path`, dan `duration` (detik).
- Audio yang didukung: MP3, WAV, OGG; maksimum 100 MB.
- Cover yang didukung: JPG, JPEG, PNG, GIF, WebP; maksimum 2 MB.

Mode `single`:

- `mode=single`, `genre_id`, dan `cover_image` wajib.
- `album_id` dan `track_number` dilarang.
- Backend membuat album single secara atomik, menetapkan Artist dari token, dan
  menetapkan track number `1`.

Mode `album`:

- `mode=album` dan `album_id` wajib.
- `genre_id`, `track_number`, dan `cover_image` opsional.
- Album harus dimiliki Artist login. Tanpa override, genre mengikuti album dan
  track number memakai nomor kosong berikutnya.

- Response `201`: resource Song lengkap dengan `artist`, `album`, `genre`, dan
  `stream_url`.

### GET /api/v1/studio/songs/{song}

- Response `200`: resource Song milik Artist.
- Response `403`: lagu dimiliki Artist lain.

### PATCH /api/v1/studio/songs/{song}

- Body parsial: `title`, `album_id`, `genre_id`, `track_number`, `cover_image`,
  `file_path`, dan `duration`.
- `duration` wajib ketika mengganti `file_path`.
- Untuk file multipart, kirim request `POST` dengan field `_method=PATCH`.
- `genre_id` kosong berarti lagu kembali mengikuti genre album.
- Album tujuan harus dimiliki Artist login. Backend selalu mempertahankan
  konsistensi `song.artist_id` dengan `album.artist_id`.
- Response `200`: resource Song yang diperbarui.

### DELETE /api/v1/studio/songs/{song}

- Response `200`: record, audio, dan cover khusus milik lagu tersebut dihapus.

## Admin User Management

- Auth: Ya (`role=admin`, akun aktif).
- Password, role, dan `is_active` tidak dapat diubah melalui endpoint update umum.

### GET /api/v1/admin/users

- Query opsional: `search`, `status=active|inactive`,
  `artist=assigned|unassigned`, `page`, dan `per_page` (maksimum 100).
- Response `200`: daftar user terbaru, relasi `artist`, `albums_count`,
  `songs_count`, dan `meta` pagination.

### GET /api/v1/admin/users/{user}

- Response `200`:
```json
{
  "success": true,
  "message": "Detail user berhasil diambil.",
  "data": {
    "user": {
      "id": 2,
      "name": "Budi",
      "email": "budi@example.com",
      "role": "user",
      "is_active": true,
      "artist": null,
      "albums_count": 0,
      "songs_count": 0
    },
    "available_artists": [
      {
        "id": 5,
        "name": "Artist Legacy",
        "albums_count": 3,
        "songs_count": 12
      }
    ]
  }
}
```

### PATCH /api/v1/admin/users/{user}

- Body parsial: `name`, `email`.
- Response `200`: resource user yang diperbarui.

### POST /api/v1/admin/users/{user}/activate

- Body: tidak ada.
- Response `200`: user aktif dan resource terbaru.

### POST /api/v1/admin/users/{user}/deactivate

- Body: tidak ada.
- Menonaktifkan user sekaligus mencabut seluruh tokennya. Admin tidak dapat
  menonaktifkan akunnya sendiri.
- Response `200`: user nonaktif dan resource terbaru.

### POST /api/v1/admin/users/{user}/assign-artist

- Body:
```json
{ "artist_id": 5 }
```
- Hanya user role `user` dan Artist legacy yang belum terhubung yang dapat dipilih.
  Satu user dan satu Artist hanya dapat mempunyai satu hubungan.
- Response `200`: resource user dengan Artist yang baru terhubung.

## Genres

### GET /api/v1/genres
- Auth: Tidak
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Daftar genre berhasil diambil.",
  "data": [
    {
      "id": 1,
      "name": "Pop",
      "created_at": "2026-07-09T10:00:00.000000Z",
      "updated_at": "2026-07-09T10:00:00.000000Z"
    }
  ]
}
```

### POST /api/v1/genres
- Auth: Ya (`admin`)
- Body:
```json
{
  "name": "Indie"
}
```
- Response `201`:
```json
{
  "success": true,
  "message": "Genre berhasil ditambahkan.",
  "data": {
    "id": 9,
    "name": "Indie",
    "created_at": "2026-07-09T10:10:00.000000Z",
    "updated_at": "2026-07-09T10:10:00.000000Z"
  }
}
```

### GET /api/v1/genres/{genre}
- Auth: Tidak
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Detail genre berhasil diambil.",
  "data": {
    "id": 1,
    "name": "Pop",
    "created_at": "2026-07-09T10:00:00.000000Z",
    "updated_at": "2026-07-09T10:00:00.000000Z"
  }
}
```

### PUT/PATCH /api/v1/genres/{genre}
- Auth: Ya (`admin`)
- Body:
```json
{
  "name": "Pop Indonesia"
}
```
- Response `200`:
```json
{
  "success": true,
  "message": "Genre berhasil diperbarui.",
  "data": {
    "id": 1,
    "name": "Pop Indonesia",
    "created_at": "2026-07-09T10:00:00.000000Z",
    "updated_at": "2026-07-09T10:15:00.000000Z"
  }
}
```

### DELETE /api/v1/genres/{genre}
- Auth: Ya (`admin`)
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Genre berhasil dihapus.",
  "data": null
}
```

## Artists

### GET /api/v1/artists
- Auth: Tidak
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Daftar artist berhasil diambil.",
  "data": [
    {
      "id": 1,
      "name": "Efek Rumah Kaca",
      "bio": "Band indie dari Jakarta",
      "image": "artists/efek-rumah-kaca.webp",
      "created_at": "2026-07-09T10:00:00.000000Z",
      "updated_at": "2026-07-09T10:00:00.000000Z"
    }
  ]
}
```

### POST /api/v1/artists
- Auth: Ya (`admin`)
- Body (`multipart/form-data`):
```text
name=Efek Rumah Kaca
bio=Band indie dari Jakarta
image=<file: efek-rumah-kaca.webp>
```
- Response `201`:
```json
{
  "success": true,
  "message": "Artist berhasil ditambahkan.",
  "data": {
    "id": 11,
    "name": "Efek Rumah Kaca",
    "bio": "Band indie dari Jakarta",
    "image": "artists/efek-rumah-kaca.webp",
    "created_at": "2026-07-09T10:20:00.000000Z",
    "updated_at": "2026-07-09T10:20:00.000000Z"
  }
}
```

### GET /api/v1/artists/{artist}
- Auth: Tidak
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Detail artist berhasil diambil.",
  "data": {
    "id": 1,
    "name": "Efek Rumah Kaca",
    "bio": "Band indie dari Jakarta",
    "image": "artists/efek-rumah-kaca.webp",
    "created_at": "2026-07-09T10:00:00.000000Z",
    "updated_at": "2026-07-09T10:00:00.000000Z"
  }
}
```

### PUT/PATCH /api/v1/artists/{artist}
- Auth: Ya (`admin`)
- Body (`multipart/form-data`):
```text
name=Efek Rumah Kaca
bio=Band indie alternatif dari Jakarta
image=<file: efek-rumah-kaca-baru.webp>
```
- Response `200`:
```json
{
  "success": true,
  "message": "Artist berhasil diperbarui.",
  "data": {
    "id": 1,
    "name": "Efek Rumah Kaca",
    "bio": "Band indie alternatif dari Jakarta",
    "image": "artists/efek-rumah-kaca-baru.webp",
    "created_at": "2026-07-09T10:00:00.000000Z",
    "updated_at": "2026-07-09T10:25:00.000000Z"
  }
}
```

### DELETE /api/v1/artists/{artist}
- Auth: Ya (`admin`)
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Artist berhasil dihapus.",
  "data": null
}
```
## Albums

### GET /api/v1/albums
- Auth: Tidak
- Query opsional: `artist_id`, `genre_id`, `sort` (`release_date` atau `created_at`)
- Urutan menurun; default `sort=release_date`, dengan `id` menurun sebagai tie-breaker
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Daftar album berhasil diambil.",
  "data": [
    {
      "id": 1,
      "title": "Sinestesia",
      "cover_image": "albums/sinestesia.webp",
      "release_date": "2015-12-18",
      "artist": {
        "id": 1,
        "name": "Efek Rumah Kaca"
      },
      "genre": {
        "id": 1,
        "name": "Indie"
      },
      "created_at": "2026-07-09T10:00:00.000000Z",
      "updated_at": "2026-07-09T10:00:00.000000Z"
    }
  ]
}
```

### POST /api/v1/albums
- Auth: Ya (`admin`)
- Body (`multipart/form-data`):
```text
artist_id=1
genre_id=1
title=Sinestesia
cover_image=<file: sinestesia.webp>
release_date=2015-12-18
```
- Response `201`:
```json
{
  "success": true,
  "message": "Album berhasil ditambahkan.",
  "data": {
    "id": 21,
    "title": "Sinestesia",
    "cover_image": "albums/sinestesia.webp",
    "release_date": "2015-12-18",
    "artist": {
      "id": 1,
      "name": "Efek Rumah Kaca"
    },
    "genre": {
      "id": 1,
      "name": "Indie"
    },
    "created_at": "2026-07-09T10:30:00.000000Z",
    "updated_at": "2026-07-09T10:30:00.000000Z"
  }
}
```

### GET /api/v1/albums/{album}
- Auth: Tidak
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Detail album berhasil diambil.",
  "data": {
    "id": 1,
    "title": "Sinestesia",
    "cover_image": "albums/sinestesia.webp",
    "release_date": "2015-12-18",
    "artist": {
      "id": 1,
      "name": "Efek Rumah Kaca"
    },
    "genre": {
      "id": 1,
      "name": "Indie"
    },
    "songs": [
      {
        "id": 1,
        "title": "Biru",
        "duration": 321,
        "track_number": 1,
        "play_count": 14,
        "stream_url": "http://localhost/api/v1/songs/1/stream"
      }
    ],
    "created_at": "2026-07-09T10:00:00.000000Z",
    "updated_at": "2026-07-09T10:00:00.000000Z"
  }
}
```

### PUT/PATCH /api/v1/albums/{album}
- Auth: Ya (`admin`)
- Body (`multipart/form-data`):
```text
artist_id=1
genre_id=1
title=Sinestesia Remaster
cover_image=<file: sinestesia-remaster.webp>
release_date=2015-12-18
```
- Response `200`:
```json
{
  "success": true,
  "message": "Album berhasil diperbarui.",
  "data": {
    "id": 1,
    "title": "Sinestesia Remaster",
    "cover_image": "albums/sinestesia-remaster.webp",
    "release_date": "2015-12-18",
    "artist": {
      "id": 1,
      "name": "Efek Rumah Kaca"
    },
    "genre": {
      "id": 1,
      "name": "Indie"
    },
    "created_at": "2026-07-09T10:00:00.000000Z",
    "updated_at": "2026-07-09T10:35:00.000000Z"
  }
}
```

### DELETE /api/v1/albums/{album}
- Auth: Ya (`admin`)
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Album berhasil dihapus.",
  "data": null
}
```

## Songs

Field `cover_image` bersifat opsional. Nilainya berupa path relatif pada disk public (atau `null`) dan ikut dikembalikan pada setiap representasi lagu, termasuk lagu yang dinest di album, playlist, likes, history, dan search.
Field `duration` wajib berupa detik positif; form admin mengisinya otomatis dari metadata file audio. `track_number` wajib dan harus unik di dalam album yang sama.

### GET /api/v1/songs
- Auth: Tidak
- Query opsional: `album_id`, `artist_id`, `genre_id`, `page`, `sort`, `per_page`
  - `sort`: `id` (default, terbaru) atau `play_count` (paling sering diputar)
  - `per_page`: jumlah item per halaman, default `20`, maksimum `100`
- Urutan: menurun berdasarkan kolom `sort`; default `id` menurun (terbaru)
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Daftar lagu berhasil diambil.",
  "data": [
    {
      "id": 1,
      "title": "Biru",
      "duration": 321,
      "track_number": 1,
      "play_count": 14,
      "stream_url": "http://localhost/api/v1/songs/1/stream",
      "cover_image": "song-covers/biru.webp",
      "artist": {
        "id": 1,
        "name": "Efek Rumah Kaca"
      },
      "album": {
        "id": 1,
        "title": "Sinestesia"
      },
      "genre": {
        "id": 1,
        "name": "Indie"
      },
      "created_at": "2026-07-09T10:00:00.000000Z",
      "updated_at": "2026-07-09T10:00:00.000000Z"
    }
  ],
  "meta": {
    "current_page": 1,
    "last_page": 1,
    "per_page": 20,
    "total": 1
  }
}
```

### POST /api/v1/songs
- Auth: Ya (`admin`)
- Body (`multipart/form-data`):
```text
title=Biru
artist_id=1
album_id=1
genre_id=1
file_path=<file: biru.mp3>
cover_image=<file: biru.webp>
duration=321
track_number=1
```
- Response `201`:
```json
{
  "success": true,
  "message": "Lagu berhasil ditambahkan.",
  "data": {
    "id": 31,
    "title": "Biru",
    "duration": 321,
    "track_number": 1,
    "play_count": 0,
    "stream_url": "http://localhost/api/v1/songs/31/stream",
    "cover_image": "song-covers/biru.webp",
    "artist": {
      "id": 1,
      "name": "Efek Rumah Kaca"
    },
    "album": {
      "id": 1,
      "title": "Sinestesia"
    },
    "genre": {
      "id": 1,
      "name": "Indie"
    },
    "created_at": "2026-07-09T10:40:00.000000Z",
    "updated_at": "2026-07-09T10:40:00.000000Z"
  }
}
```

### GET /api/v1/songs/{song}
- Auth: Tidak
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Detail lagu berhasil diambil.",
  "data": {
    "id": 1,
    "title": "Biru",
    "duration": 321,
    "track_number": 1,
    "play_count": 14,
    "stream_url": "http://localhost/api/v1/songs/1/stream",
    "cover_image": "song-covers/biru.webp",
    "artist": {
      "id": 1,
      "name": "Efek Rumah Kaca"
    },
    "album": {
      "id": 1,
      "title": "Sinestesia"
    },
    "genre": {
      "id": 1,
      "name": "Indie"
    },
    "created_at": "2026-07-09T10:00:00.000000Z",
    "updated_at": "2026-07-09T10:00:00.000000Z"
  }
}
```

### PUT/PATCH /api/v1/songs/{song}
- Auth: Ya (`admin`)
- Body (`multipart/form-data`):
```text
title=Biru Live
artist_id=1
album_id=1
genre_id=1
file_path=<file: biru-live.mp3>
cover_image=<file: biru-live.webp>
duration=330
track_number=1
```
- Response `200`:
```json
{
  "success": true,
  "message": "Lagu berhasil diperbarui.",
  "data": {
    "id": 1,
    "title": "Biru Live",
    "duration": 330,
    "track_number": 1,
    "play_count": 14,
    "stream_url": "http://localhost/api/v1/songs/1/stream",
    "cover_image": "song-covers/biru-live.webp",
    "artist": {
      "id": 1,
      "name": "Efek Rumah Kaca"
    },
    "album": {
      "id": 1,
      "title": "Sinestesia"
    },
    "genre": {
      "id": 1,
      "name": "Indie"
    },
    "created_at": "2026-07-09T10:00:00.000000Z",
    "updated_at": "2026-07-09T10:45:00.000000Z"
  }
}
```

### DELETE /api/v1/songs/{song}
- Auth: Ya (`admin`)
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Lagu berhasil dihapus.",
  "data": null
}
```

### GET /api/v1/songs/{song}/stream
- Auth: Tidak
- Body: tidak ada
- Header opsional: `Range: bytes=0-1048575`
- Endpoint stream tidak mengubah `play_count`; pencatatan dilakukan terpisah setelah ambang dengar terpenuhi.
- Response sukses `200` atau `206`: binary audio stream, bukan JSON
```text
Content-Type: audio/mpeg
Content-Length: 1048576
Accept-Ranges: bytes
Content-Range: bytes 0-1048575/5230000
```
- Response error `404` atau `416`:
```json
{
  "success": false,
  "message": "File audio tidak ditemukan.",
  "errors": {}
}
```

### POST /api/v1/songs/{song}/play
- Auth: Tidak
- Body: tidak ada
- Dipanggil satu kali oleh player setelah lagu didengarkan selama 10 detik, atau 50% durasi untuk lagu yang lebih pendek.
- Response `200`:
```json
{
  "success": true,
  "message": "Pemutaran lagu berhasil dicatat.",
  "data": {
    "song_id": 1,
    "play_count": 15
  }
}
```

## Playlists

### GET /api/v1/playlists
- Auth: Ya
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Daftar playlist berhasil diambil.",
  "data": [
    {
      "id": 1,
      "name": "Favorit Pagi",
      "description": "Playlist untuk kerja",
      "cover_image": "playlists/favorit-pagi.webp",
      "is_public": true,
      "songs_count": 12,
      "created_at": "2026-07-09T10:00:00.000000Z",
      "updated_at": "2026-07-09T10:00:00.000000Z"
    }
  ]
}
```

### POST /api/v1/playlists
- Auth: Ya
- Body (`multipart/form-data`):
```text
name=Favorit Pagi
description=Playlist untuk kerja
cover_image=<file: favorit-pagi.webp>
is_public=1
```
- Response `201`:
```json
{
  "success": true,
  "message": "Playlist berhasil dibuat.",
  "data": {
    "id": 7,
    "name": "Favorit Pagi",
    "description": "Playlist untuk kerja",
    "cover_image": "playlists/favorit-pagi.webp",
    "is_public": true,
    "created_at": "2026-07-09T10:50:00.000000Z",
    "updated_at": "2026-07-09T10:50:00.000000Z"
  }
}
```

### GET /api/v1/playlists/{playlist}
- Auth: Ya
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Detail playlist berhasil diambil.",
  "data": {
    "id": 1,
    "name": "Favorit Pagi",
    "description": "Playlist untuk kerja",
    "cover_image": "playlists/favorit-pagi.webp",
    "is_public": true,
    "songs": [
      {
        "id": 1,
        "title": "Biru",
        "duration": 321,
        "track_number": 1,
        "play_count": 14,
        "stream_url": "http://localhost/api/v1/songs/1/stream"
      }
    ],
    "created_at": "2026-07-09T10:00:00.000000Z",
    "updated_at": "2026-07-09T10:00:00.000000Z"
  }
}
```

### PUT/PATCH /api/v1/playlists/{playlist}
- Auth: Ya
- Body (`multipart/form-data`):
```text
name=Favorit Sore
description=Playlist untuk pulang
cover_image=<file: favorit-sore.webp>
is_public=0
```
- Response `200`:
```json
{
  "success": true,
  "message": "Playlist berhasil diperbarui.",
  "data": {
    "id": 1,
    "name": "Favorit Sore",
    "description": "Playlist untuk pulang",
    "cover_image": "playlists/favorit-sore.webp",
    "is_public": false,
    "created_at": "2026-07-09T10:00:00.000000Z",
    "updated_at": "2026-07-09T10:55:00.000000Z"
  }
}
```

### DELETE /api/v1/playlists/{playlist}
- Auth: Ya
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Playlist berhasil dihapus.",
  "data": null
}
```

### POST /api/v1/playlists/{playlist}/songs
- Auth: Ya
- Body:
```json
{
  "song_id": 12
}
```
- Response `200`:
```json
{
  "success": true,
  "message": "Lagu berhasil ditambahkan ke playlist.",
  "data": {
    "id": 1,
    "name": "Favorit Pagi",
    "songs": [
      {
        "id": 12,
        "title": "Jatuh Cinta Itu Biasa Saja",
        "stream_url": "http://localhost/api/v1/songs/12/stream"
      }
    ]
  }
}
```

### DELETE /api/v1/playlists/{playlist}/songs/{song}
- Auth: Ya
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Lagu berhasil dihapus dari playlist.",
  "data": null
}
```

### PUT /api/v1/playlists/{playlist}/reorder
- Auth: Ya
- Body:
```json
{
  "songs": [
    {
      "song_id": 12,
      "position": 1
    },
    {
      "song_id": 5,
      "position": 2
    }
  ]
}
```
- Response `200`:
```json
{
  "success": true,
  "message": "Urutan lagu berhasil diperbarui.",
  "data": {
    "id": 1,
    "name": "Favorit Pagi",
    "songs": [
      {
        "id": 12,
        "title": "Jatuh Cinta Itu Biasa Saja",
        "stream_url": "http://localhost/api/v1/songs/12/stream"
      },
      {
        "id": 5,
        "title": "Biru",
        "stream_url": "http://localhost/api/v1/songs/5/stream"
      }
    ]
  }
}
```
## Likes

### GET /api/v1/likes
- Auth: Ya
- Query opsional: `per_page` (integer 1-100, default `20`)
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Daftar lagu yang disukai berhasil diambil.",
  "data": [
    {
      "id": 1,
      "song": {
        "id": 12,
        "title": "Jatuh Cinta Itu Biasa Saja",
        "stream_url": "http://localhost/api/v1/songs/12/stream"
      },
      "created_at": "2026-07-09T11:00:00.000000Z"
    }
  ],
  "meta": {
    "current_page": 1,
    "last_page": 1,
    "per_page": 20,
    "total": 1
  }
}
```

### POST /api/v1/likes
- Auth: Ya
- Body:
```json
{
  "song_id": 12
}
```
- Response `201` atau `200`:
```json
{
  "success": true,
  "message": "Lagu berhasil disukai.",
  "data": {
    "liked": true,
    "song_id": 12
  }
}
```

## Play History

### GET /api/v1/history
- Auth: Ya
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Riwayat pemutaran berhasil diambil.",
  "data": [
    {
      "id": 1,
      "song": {
        "id": 12,
        "title": "Jatuh Cinta Itu Biasa Saja",
        "stream_url": "http://localhost/api/v1/songs/12/stream"
      },
      "played_at": "2026-07-09T11:05:00.000000Z"
    }
  ],
  "meta": {
    "current_page": 1,
    "last_page": 1,
    "per_page": 20,
    "total": 1
  }
}
```

### POST /api/v1/history
- Auth: Ya
- Body:
```json
{
  "song_id": 12
}
```
- Response `201`:
```json
{
  "success": true,
  "message": "Riwayat pemutaran berhasil dicatat.",
  "data": {
    "id": 99,
    "song": {
      "id": 12,
      "title": "Jatuh Cinta Itu Biasa Saja",
      "stream_url": "http://localhost/api/v1/songs/12/stream"
    },
    "played_at": "2026-07-09T11:05:00.000000Z"
  }
}
```

## Search

### GET /api/v1/search?q=keyword
- Auth: Tidak
- Body: tidak ada
- Response `200`:
```json
{
  "success": true,
  "message": "Hasil pencarian berhasil diambil.",
  "data": {
    "songs": [
      {
        "id": 12,
        "title": "Jatuh Cinta Itu Biasa Saja",
        "stream_url": "http://localhost/api/v1/songs/12/stream"
      }
    ],
    "albums": [
      {
        "id": 2,
        "title": "Jatuh Cinta Itu Biasa Saja",
        "cover_image": "albums/jatuh-cinta.webp"
      }
    ],
    "artists": [
      {
        "id": 5,
        "name": "Efek Rumah Kaca",
        "image": "artists/efek-rumah-kaca.webp"
      }
    ]
  }
}
```

## Error umum yang sering ditemui

### 401 Unauthenticated
```json
{
  "success": false,
  "message": "Anda belum login.",
  "errors": {}
}
```

### 403 Forbidden
```json
{
  "success": false,
  "message": "Akses ditolak. Hanya admin yang diizinkan.",
  "errors": {}
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "Data tidak ditemukan.",
  "errors": {}
}
```

### 422 Validation Error
```json
{
  "success": false,
  "message": "Validasi gagal.",
  "errors": {
    "song_id": [
      "The song id field is required."
    ]
  }
}
```

### 409 Conflict

Dipakai saat profil Artist belum tersedia atau album yang masih berisi lagu
hendak dihapus.

```json
{
  "success": false,
  "message": "Profil Artist belum tersedia. Lengkapi profil terlebih dahulu.",
  "errors": {
    "artist": ["Profil Artist belum tersedia."]
  }
}
```

### 413 Payload Too Large

```json
{
  "success": false,
  "message": "Ukuran request melebihi batas server.",
  "errors": {
    "file_path": ["Ukuran file audio melebihi batas server."]
  }
}
```

### 429 Too Many Requests

```json
{
  "success": false,
  "message": "Terlalu banyak request. Silakan coba lagi nanti.",
  "errors": {}
}
```
