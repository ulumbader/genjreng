# API.md

## Ringkasan

- Base URL: `/api/v1`
- Header auth untuk endpoint privat: `Authorization: Bearer {token}`
- Endpoint upload file memakai `multipart/form-data`
- Semua endpoint mengembalikan wrapper JSON `success`, `message`, dan `data` atau `errors`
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
      "role": "user"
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
      "role": "admin"
    },
    "token": "2|plain-text-token"
  }
}
```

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
    "created_at": "2026-07-09T10:00:00.000000Z",
    "updated_at": "2026-07-09T10:00:00.000000Z"
  }
}
```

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
