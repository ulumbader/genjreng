## [Recommendation Phase 0-5 Backend] - Personalisasi Rekomendasi Beranda - 2026-08-04

### Ditambahkan

- Engine hybrid content-based `hybrid-content-v1` dari like, playlist, dan
  qualified play dengan time decay, explicit floor, repeat cap, confidence
  blend, recent-play penalty, freshness, popularity, dan exploration harian
  deterministik pada timezone `Asia/Jakarta`.
- Candidate pool maksimum 500 lagu, eager loading nullable-safe, diversity
  re-ranking dengan relaksasi terurut, deduplikasi global antar-section, dan
  reason code yang aman untuk client.
- Endpoint privat `GET /api/v1/recommendations/home` untuk user/admin aktif,
  feature flag popular fallback, Resource khusus, cache 600 detik per user,
  structured log aman, serta wrapper error `429` yang konsisten.
- Invalidasi cache best-effort setelah like/unlike, playlist add/remove/destroy,
  dan qualified play, dilindungi generation token dan lock per user agar build
  lama tidak dapat menulis ulang cache setelah invalidasi; reorder playlist
  sengaja tidak mengubah taste profile.
- History play diagregasi di SQL dengan time decay dan repeat cap yang sama,
  serta dibatasi pada 500 lagu berbeda yang paling baru diputar secara default.
  Candidate genre memakai genre album hanya saat `songs.genre_id` bernilai
  `null`, dan daftar likes mendukung `per_page` 1-100 (default 20).
- Fixture testing deterministik untuk user Rock, Jazz, campuran, cold-start,
  serta unit/feature test algoritma, auth, relasi nullable, cache isolation,
  invalidasi termasuk stale-write race, agregasi history, genre override,
  pagination likes, rate limit, query guard, observability, dan fallback.

### File yang dibuat/diubah

- `config/recommendations.php`, `.env.example`
- `app/Services/Recommendations/*`
- `app/Http/Controllers/Api/RecommendationController.php`
- `app/Http/Resources/HomeRecommendationResource.php`, `app/Http/Resources/RecommendationItemResource.php`
- `app/Http/Requests/ToggleLikeRequest.php`, `app/Http/Requests/IndexLikesRequest.php`, `app/Http/Requests/AddPlaylistSongRequest.php`, `app/Http/Requests/StorePlayHistoryRequest.php`
- `app/Http/Controllers/Api/LikeController.php`, `app/Http/Controllers/Api/PlaylistController.php`, `app/Http/Controllers/Api/PlayHistoryController.php`
- `app/Exceptions/Handler.php`, `app/Http/Middleware/Authenticate.php`, `routes/api.php`
- `tests/Unit/Recommendations/*`, `tests/Feature/HomeRecommendationTest.php`, `tests/Support/*`
- `API.md`, `CHANGELOG.md`

### Catatan

- Baseline sebelum perubahan: 40 test/185 assertion; 3 like, 2 item playlist,
  89 play history, dan 2 user aktif mempunyai sinyal pada database utama.
- Inventaris index dan `EXPLAIN` menunjukkan foreign-key index yang ada cukup
  untuk query aktual MVP. Tidak ada migration atau backup baru karena perubahan
  schema tidak terbukti diperlukan; migration lama dan data utama tidak diubah.
- Evaluasi katalog lokal: 177 kandidat, request personal tanpa cache 17 query/55,60 ms,
  cold-start 12 query/31,36 ms, lalu cache hit 0 query/1,85 ms atau lebih cepat.
  Hasil mempunyai 0 duplikat, coverage hingga 11 artist dan 7 genre pada profil
  personal, serta top result Rock/Jazz fixture berbeda dan sesuai genre dominan.
- Seluruh 68 test dan 674 assertion lulus; Pint pada 33 file terkait lulus,
  `php artisan route:list --path=api` menampilkan 59 route, dan smoke test HTTP
  endpoint tanpa token mengembalikan wrapper `401` yang benar, termasuk tanpa
  header `Accept: application/json`.
- Fitur dapat dimatikan tanpa rollback dengan
  `RECOMMENDATIONS_ENABLED=false`; endpoint tetap `200` dengan strategy
  `popular_fallback` setelah konfigurasi Laravel dimuat ulang.

---

## [Phase 7] - Polish dan Verifikasi Artist Studio Lokal - 2026-08-04

### Ditambahkan

- Feature test auth, ownership, Admin Users, upload, lifecycle file, HTTP Range, dan batas ukuran media.
- Delete Artist oleh Admin membersihkan image, cover album, audio, dan cover song hasil cascade tanpa menghapus path yang masih direferensikan record lain.
- Response API konsisten untuk `403`, `409`, `413`, dan validasi `422`.
- Konfigurasi PHPUnit dikunci ke database terpisah `genjreng_testing`.

### File yang dibuat/diubah

- `tests/Feature/*Studio*Test.php`, `tests/Feature/AdminUserManagementTest.php`, `tests/Feature/AuthArtistOwnershipTest.php`
- `tests/Feature/ArtistMediaCleanupTest.php`
- `tests/Feature/SongStreamingRangeTest.php`
- `app/Exceptions/Handler.php`, `app/Http/Controllers/Api/SongController.php`
- `phpunit.xml`, `.env.example`, `API.md`, `CHANGELOG.md`, `../README.md`

### Catatan

- Seluruh 40 test dan 185 assertion lulus; file PHP feature lolos syntax dan style check terarah.
- Terdapat 58 route API tanpa nama route duplikat.
- Dua migration additive dijalankan pada database utama setelah backup. Data tetap 7 user, 12 artist, 29 album, 177 song, dan 9 genre; mismatch ownership dan track duplikat tetap 0.
- Audio 102400 KB diterima, 102401 KB ditolak, dan cover 2049 KB ditolak.

---

## [Phase 6] - Upload ke Album dan Dukungan Bulk - 2026-08-04

### Ditambahkan

- Upload lagu ke album milik Artist dengan genre default, cover opsional, dan nomor track kosong berikutnya.
- Lock album dan pemeriksaan ulang ownership untuk dua upload paralel.
- Retry per file dapat memakai endpoint yang sama tanpa mengulang file yang berhasil.

### File yang dibuat/diubah

- `app/Http/Controllers/Api/StudioSongController.php`
- `app/Http/Requests/StoreStudioSongRequest.php`, `app/Http/Requests/UpdateStudioSongRequest.php`
- `app/Services/Studio/StudioSongService.php`, `app/Services/MediaStorage.php`
- `config/uploads.php`, `tests/Feature/StudioUploadTest.php`

### Catatan

- Backend tidak menerima `artist_id` dari Artist; album dan Artist selalu diturunkan dari token dan resource milik user.

---

## [Phase 5] - Quick Upload Single - 2026-08-04

### Ditambahkan

- Mode `single` membuat album dan song dalam satu transaction dengan track number 1.
- Audio disimpan pada disk public, sedangkan cover menjadi cover album agar dapat dipakai sebagai default lagu.
- Batas upload dipusatkan pada config: audio 100 MB dan cover 2 MB.

### File yang dibuat/diubah

- `app/Http/Controllers/Api/StudioSongController.php`
- `app/Services/Studio/StudioSongService.php`, `config/uploads.php`
- Request upload Studio dan request media Admin existing

### Catatan

- Jika penyimpanan atau transaction gagal, file baru dibersihkan dan record parsial tidak ditinggalkan.

---

## [Phase 4] - Endpoint Artist Studio - 2026-08-04

### Ditambahkan

- Dashboard, upsert profil Artist, daftar/detail/CRUD album, dan daftar/detail/CRUD song milik Artist login.
- Pagination, pencarian, statistik katalog, upload limits, dan onboarding untuk user legacy tanpa Artist.
- Delete album berisi lagu ditolak dengan status `409` untuk melindungi katalog.

### File yang dibuat/diubah

- `app/Http/Controllers/Api/Studio*Controller.php`
- `app/Http/Requests/*Studio*Request.php`
- `app/Http/Resources/StudioAlbumResource.php`
- `app/Services/Studio/StudioArtistResolver.php`, `routes/api.php`

### Catatan

- Seluruh endpoint Studio memakai `auth:sanctum`, middleware akun aktif, dan Policy ownership.

---

## [Phase 3] - Admin User Management - 2026-08-04

### Ditambahkan

- Endpoint list/detail/update user, activate, deactivate, dan assign Artist legacy.
- Filter status/mapping, pagination, jumlah album/song, dan daftar Artist yang belum terhubung.
- Deactivate mencabut seluruh token; admin tidak dapat menonaktifkan dirinya sendiri.

### File yang dibuat/diubah

- `app/Http/Controllers/Api/AdminUserController.php`
- `app/Http/Requests/AssignArtistRequest.php`, `app/Http/Requests/IndexAdminUsersRequest.php`, `app/Http/Requests/UpdateAdminUserRequest.php`
- `app/Http/Resources/AdminUserResource.php`, `app/Http/Resources/AdminAvailableArtistResource.php`
- `routes/api.php`, `tests/Feature/AdminUserManagementTest.php`

### Catatan

- Assignment memakai transaction dan row lock; user maupun Artist yang sudah terhubung ditolak.

---

## [Phase 2] - Policy Ownership Artist - 2026-08-04

### Ditambahkan

- `ArtistPolicy`, `AlbumPolicy`, dan `SongPolicy` dengan override global untuk Admin.
- Pemeriksaan ownership pada mutasi Artist, Album, dan Song serta konsistensi Artist album-song.
- Middleware akun aktif pada seluruh endpoint privat existing dan endpoint baru.

### File yang dibuat/diubah

- `app/Policies/ArtistPolicy.php`, `app/Policies/AlbumPolicy.php`, `app/Policies/SongPolicy.php`
- `app/Providers/AuthServiceProvider.php`, `app/Http/Middleware/EnsureUserIsActive.php`, `app/Http/Kernel.php`
- Controller dan request Artist/Album/Song, `routes/api.php`
- `tests/Feature/StudioAuthorizationTest.php`

### Catatan

- Artist A menerima `403` untuk resource Artist B; Admin tetap dapat memakai CRUD musik existing.

---

## [Phase 1] - Relasi User dan Artist - 2026-08-04

### Ditambahkan

- Kolom nullable-unique `artists.user_id` dengan foreign key `nullOnDelete`.
- Kolom `users.is_active` dengan default `true`, relasi model, dan helper role.
- Register atomik membuat User dan Artist; auth response memuat Artist dan status aktif.
- Login user nonaktif ditolak dengan `403`.

### File yang dibuat/diubah

- `database/migrations/2026_08_04_000011_add_user_id_to_artists_table.php`
- `database/migrations/2026_08_04_000012_add_is_active_to_users_table.php`
- `app/Models/User.php`, `app/Models/Artist.php`, factory terkait
- `app/Http/Controllers/Api/AuthController.php`, `app/Http/Resources/AuthUserResource.php`
- `tests/Feature/AuthArtistOwnershipTest.php`

### Catatan

- Seluruh 12 Artist legacy dipertahankan dengan `user_id=null`; mapping hanya dilakukan manual oleh Admin.

---

## [Phase 0] - Backup dan Baseline Artist Studio - 2026-08-04

### Ditambahkan

- Backup SQL sebelum migration di `storage/app/backups/genjreng_before_artist_studio_2026-08-04.sql`.
- Database testing MySQL terisolasi untuk seluruh test otomatis.
- Apache Laragon diselaraskan ke PHP 8.1.10 dan limit upload lokal 100M/110M dengan timeout 300 detik.

### File yang dibuat/diubah

- Konfigurasi Laragon lokal di luar repository (dengan backup konfigurasi sebelum perubahan)
- `storage/app/backups/genjreng_before_artist_studio_2026-08-04.sql` (diabaikan Git)
- `phpunit.xml`, `CHANGELOG.md`

### Catatan

- Baseline: 7 user, 12 artist, 29 album, 177 song, dan 9 genre.
- Baseline backend 11 test/22 assertion lulus; frontend lint dan build lulus sebelum feature work.
- Tidak ada upgrade PHP/Laravel, deploy, `migrate:fresh`, atau `migrate:refresh`.

---

## [Repository] - Integrasi Monorepo Lokal - 2026-08-03

### Ditambahkan

- Backend Laravel digabungkan dengan frontend ke dalam satu repository Git di root folder `music`.
- Aturan ignore root melindungi `.env`, dependency, build output, log, cache, dan storage lokal dari commit.
- Dokumentasi root menjelaskan cara menjalankan backend dan frontend pada localhost.

### File yang dibuat/diubah

- `../.gitignore`
- `../.gitattributes`
- `../README.md`
- `CHANGELOG.md`

### Catatan

- Push ke GitHub hanya untuk version control; tidak ada deployment aplikasi.
- PHP 8.1.10, Laravel 10.50.2, MySQL Laragon, API v1, schema database, dan data lokal tidak diubah.

---

## [Hotfix] - GET /songs: Tambah Parameter sort dan per_page - 2026-07-11

### Ditambahkan

- `GET /api/v1/songs` kini menerima query parameter opsional:
  - `sort`: `id` (default, terbaru) atau `play_count` (paling sering diputar). Input di luar daftar whitelist diabaikan dan fallback ke default `id`.
  - `per_page`: jumlah item per halaman, default `20`, maksimum `100`.
- Perubahan ini tidak breaking — pemanggil yang tidak mengirim parameter baru mendapatkan behavior yang sama seperti sebelumnya.

### File yang dibuat/diubah

- `app/Http/Controllers/Api/SongController.php` — method `index()`: tambah whitelist sort, tambah `per_page` configurable
- `API.md` — update dokumentasi `GET /api/v1/songs`
- `CHANGELOG.md`

---

## [Stage 20] - Perbaikan Akses Storage Cover Playlist - 2026-07-11

### Diperbaiki

- `public/storage` yang sebelumnya berupa direktori biasa diganti menjadi junction ke `storage/app/public`.
- Cover playlist yang tersimpan pada disk public sekarang dapat diakses melalui URL `/storage/playlists/{filename}`.
- File album, artist, cover lagu, dan audio lama tetap tersedia melalui jalur storage yang sama.

### File yang dibuat/diubah

- `public/storage` - junction diperbaiki
- `CHANGELOG.md`

### Catatan

- Seluruh isi direktori publik lama sudah tersedia di `storage/app/public`; backup sementara dihapus setelah verifikasi tanpa kehilangan file unik.
- Cover playlist yang sebelumnya merespons 404 kini merespons `200 image/jpeg`; cover album pembanding tetap merespons 200.
- `php artisan route:list --path=api` berhasil dan menampilkan 39 route.

## [Stage 19] - Dokumentasi Gambar Hasil Pencarian - 2026-07-11

### Ditambahkan
- Dokumentasi field `cover_image` pada hasil album dan `image` pada hasil artist di endpoint search.

### File yang dibuat/diubah
- `API.md`
- `CHANGELOG.md`

### Catatan
- Backend tidak memerlukan perubahan kode karena `AlbumResource` dan `ArtistResource` sudah mengirim kedua field tersebut.

---

## [Stage 18] - Pencatatan Jumlah Pemutaran - 2026-07-11

### Ditambahkan
- Endpoint publik `POST /songs/{song}/play` untuk menaikkan `play_count` secara atomik.
- Pemisahan pencatatan play dari request streaming dan HTTP Range.
- Feature test increment counter dan response 404 untuk lagu yang tidak ada.

### File yang dibuat/diubah
- `app/Http/Controllers/Api/SongController.php`
- `routes/api.php`
- `tests/Feature/SongPlayCountTest.php` - baru
- `API.md`
- `CHANGELOG.md`

### Catatan
- Endpoint stream tidak lagi menaikkan counter sehingga request Range/seek tidak menyebabkan hitungan ganda.
- `php artisan test` berhasil: 11 test, 22 assertion; route API lagu sekarang 7.

---

## [Stage 17] - Urutan Album Terbaru - 2026-07-11

### Ditambahkan
- Parameter aman `sort=release_date|created_at` pada endpoint daftar album.
- Urutan menurun yang deterministik dengan `id DESC` sebagai tie-breaker; default berdasarkan tanggal rilis.
- Feature test untuk urutan tanggal rilis, waktu pembuatan, dan fallback input sort invalid.

### File yang dibuat/diubah
- `app/Http/Controllers/Api/AlbumController.php`
- `tests/Feature/AlbumIndexSortingTest.php` - baru
- `API.md`
- `CHANGELOG.md`

### Catatan
- Input sort memakai whitelist sehingga tidak diteruskan mentah ke SQL.
- `php artisan test` berhasil: 9 test, 17 assertion.

---

## [Stage 16] - Pagination Daftar Kelola Lagu - 2026-07-11

### Ditambahkan
- Urutan endpoint daftar lagu yang deterministik: lagu terbaru berdasarkan `id` menurun.
- Feature test untuk memastikan pagination 20 item dan lagu terbaru muncul pertama.

### File yang dibuat/diubah
- `app/Http/Controllers/Api/SongController.php`
- `tests/Feature/SongIndexPaginationTest.php` - baru
- `API.md`
- `CHANGELOG.md`

### Catatan
- Shape response dan jumlah route tidak berubah; metadata pagination tetap memakai `current_page`, `last_page`, `per_page`, dan `total`.
- `php artisan test` berhasil: 6 test, 10 assertion.

---

## [Stage 15] - Durasi Otomatis & Track Unik per Album - 2026-07-11

### Ditambahkan
- Validasi `duration` dan `track_number` wajib untuk pembuatan lagu.
- Validasi unik `track_number` dalam album yang sama pada tambah dan edit lagu.
- Composite unique index database `(album_id, track_number)` untuk mencegah duplikasi akibat request bersamaan.
- Test validasi nomor track untuk create, album berbeda, dan update lagu.

### File yang dibuat/diubah
- `database/migrations/2026_07_11_000010_enforce_unique_track_numbers_per_album.php` - baru
- `app/Http/Requests/StoreSongRequest.php`
- `app/Http/Requests/UpdateSongRequest.php`
- `tests/Feature/SongTrackNumberValidationTest.php` - baru
- `API.md`
- `CHANGELOG.md`

### Catatan
- Migration merapikan duplikasi lama sebelum membuat unique index; song ID 173 pada album ID 1 dipindahkan dari track 1 ke track 6.
- Migration berhasil dijalankan tanpa menghapus lagu dan tidak ada lagi kombinasi album/track yang duplikat.
- `php artisan test` berhasil: 5 test, 5 assertion.

---

## [Stage 14] - Cover Pribadi Lagu - 2026-07-11

### Ditambahkan
- Kolom nullable `cover_image` pada tabel `songs` melalui migration baru.
- Upload cover lagu JPEG/PNG/GIF/WebP maksimal 2 MB pada endpoint tambah dan edit lagu.
- `SongResource` sekarang selalu mengembalikan path `cover_image`; file cover lama dibersihkan saat diganti atau lagu dihapus.
- Dokumentasi request/response cover lagu pada `API.md`.

### File yang dibuat/diubah
- `database/migrations/2026_07_11_000009_add_cover_image_to_songs_table.php` - baru
- `app/Models/Song.php`
- `app/Http/Resources/SongResource.php`
- `app/Http/Requests/StoreSongRequest.php`
- `app/Http/Requests/UpdateSongRequest.php`
- `app/Http/Controllers/Api/SongController.php`
- `database/factories/SongFactory.php`
- `API.md`
- `CHANGELOG.md`

### Catatan
- Cover lagu opsional dan disimpan di disk public dalam direktori `song-covers`.
- Migration berhasil dijalankan tanpa menghapus data; `php artisan route:list --path=api` tetap menampilkan 38 route.
- Seluruh file PHP terkait lolos pemeriksaan sintaks.

---

## [Stage 13] - Finalisasi: Review Endpoint & Dokumentasi - 2026-07-09

### Ditambahkan
- Dokumentasi lengkap endpoint di `API.md`, mencakup seluruh route Stage 4-11 per modul beserta auth requirement, contoh request body, dan contoh response.
- Standardisasi format error API untuk kasus validasi, unauthenticated, model tidak ditemukan, route tidak ditemukan, dan method tidak diizinkan melalui `Handler`.
- Penyesuaian response error `416` pada endpoint streaming lagu agar mengikuti wrapper error AGENTS.md.

### File yang dibuat/diubah
- `API.md` - baru
- `app/Exceptions/Handler.php` - dimodifikasi
- `app/Http/Controllers/Api/SongController.php` - dimodifikasi
- `app/Http/Controllers/Api/AuthController.php` - dimodifikasi
- `app/Http/Controllers/Api/PlaylistController.php` - dimodifikasi
- `app/Http/Middleware/AdminMiddleware.php` - dimodifikasi
- `CHANGELOG.md` - dimodifikasi

### Catatan
- `php artisan route:list --path=api` berhasil dan menampilkan 38 endpoint API (`auth`, `genres`, `artists`, `albums`, `songs`, `playlists`, `likes`, `history`, `search`).
- `php artisan storage:link` dijalankan; symlink `public/storage` sudah ada sehingga file upload tetap dapat diakses publik.
- Review stage ini tidak menambah fitur baru di luar cakupan Stage 1-12.

# CHANGELOG.md â€” Genjreng Backend

Dokumen ini adalah **ingatan** AI agent (CLAUDE) untuk proyek Genjreng. Setiap kali sebuah stage selesai dikerjakan, WAJIB tambahkan entry baru di **paling atas** file ini (urutan kronologis terbalik â€” terbaru paling atas).

Format entry mengikuti AGENTS.md bagian 7. Jangan menghapus entry lama. Baca seluruh isi file ini sebelum memulai stage baru.

---

## [Stage 12] - Seeder & Factory (Dummy Data) - 2026-07-09

### Ditambahkan
- Factory: `UserFactory` (dimodifikasi, tambah `role` + state `admin()`), `GenreFactory`, `ArtistFactory`, `AlbumFactory`, `SongFactory`, `PlaylistFactory`.
- Seeder: `UserSeeder` (1 admin fixed + 5 user dummy), `GenreSeeder` (8 genre: Pop, Rock, Jazz, Hip-Hop, Dangdut, Elektronik, R&B, Klasik), `ArtistSeeder` (10 artist), `AlbumSeeder` (2-3 album per artist), `SongSeeder` (5-8 lagu per album).
- `DatabaseSeeder` menjalankan semua seeder dengan urutan dependency: Genre â†’ Artist â†’ Album â†’ Song â†’ User.

### Kredensial Admin Dummy
- **Email**: `admin@genjreng.test`
- **Password**: `password`
- **Role**: `admin`

### File yang dibuat/diubah
- `database/factories/UserFactory.php` â€” dimodifikasi (tambah role, admin state)
- `database/factories/GenreFactory.php` â€” baru
- `database/factories/ArtistFactory.php` â€” baru
- `database/factories/AlbumFactory.php` â€” baru
- `database/factories/SongFactory.php` â€” baru
- `database/factories/PlaylistFactory.php` â€” baru
- `database/seeders/UserSeeder.php` â€” baru
- `database/seeders/GenreSeeder.php` â€” baru
- `database/seeders/ArtistSeeder.php` â€” baru
- `database/seeders/AlbumSeeder.php` â€” baru
- `database/seeders/SongSeeder.php` â€” baru
- `database/seeders/DatabaseSeeder.php` â€” dimodifikasi

### Catatan
- `GenreSeeder` menggunakan `firstOrCreate` agar aman di-run ulang tanpa duplikat.
- `SongFactory` menyimpan `file_path` sebagai path dummy (`songs/dummy_xxx.mp3`) karena file audio asli tidak tersedia saat seeding.
- `php artisan db:seed` berhasil tanpa error.

---

## [Stage 11] - Modul Search - 2026-07-09

### Ditambahkan
- `SearchController` di `app/Http/Controllers/Api/` â€” method `search` mencari di 3 tabel (`songs.title`, `albums.title`, `artists.name`) menggunakan `LIKE '%keyword%'`.
- Response terstruktur per kategori: `data.songs`, `data.albums`, `data.artists` â€” masing-masing max 10 hasil.
- Menggunakan resource yang sudah ada: `SongResource`, `AlbumResource`, `ArtistResource`.
- Route `GET /api/v1/search?q=keyword` â€” publik, tanpa auth. Query `q` wajib min 1 karakter (422 jika kosong).

### File yang dibuat/diubah
- `app/Http/Controllers/Api/SearchController.php` â€” baru
- `routes/api.php` â€” dimodifikasi (tambah route search)

### Catatan
- Pencarian menggunakan query builder LIKE biasa (cukup untuk MVP). Full-text search / Elasticsearch bisa ditambahkan nanti.
- Total route sekarang: 38.
- Backend MVP **Genjreng selesai**. Semua modul yang disebutkan di AGENTS.md sudah diimplementasikan.

---

## [Stage 10] - Modul Likes & Play History - 2026-07-09

### Ditambahkan
- `LikeController` â€” `index` (liked songs paginated), `store` (toggle like/unlike, return `liked: true/false`).
- `PlayHistoryController` â€” `index` (riwayat unik per lagu, terbaru dulu, paginated), `store` (catat play baru dengan `played_at = now()`).
- `LikeResource` dan `PlayHistoryResource`.
- Route: `GET/POST /api/v1/likes` dan `GET/POST /api/v1/history` â€” semua middleware `auth:sanctum`.

### File yang dibuat/diubah
- `app/Http/Controllers/Api/LikeController.php` â€” baru
- `app/Http/Controllers/Api/PlayHistoryController.php` â€” baru
- `app/Http/Resources/LikeResource.php` â€” baru
- `app/Http/Resources/PlayHistoryResource.php` â€” baru
- `routes/api.php` â€” dimodifikasi (tambah route likes & history)

### Catatan
- Like `store` bersifat toggle: POST pertama = like, POST kedua = unlike. Response menyertakan `liked: true/false`.
- Play history `index` menggunakan `joinSub` + `MAX(id) GROUP BY song_id` untuk distinct per lagu (hanya tampilkan play terakhir).
- Endpoint play history `store` terpisah dari logic `play_count` increment di Stage 8 (stream). Frontend memanggil keduanya secara independen.
- Total route sekarang: 37.
- Siap lanjut ke **Stage 11: Pencarian**.

---

## [Stage 9] - Modul Playlist (User CRUD + Add/Remove/Reorder Lagu) - 2026-07-09

### Ditambahkan
- `PlaylistController` di `app/Http/Controllers/Api/` â€” semua endpoint middleware `auth:sanctum`.
- CRUD playlist: index (hanya milik user login), store, show (eager load songs urut position), update, destroy â€” semua cek ownership (403 jika bukan pemilik).
- Endpoint tambahan:
  - `POST /api/v1/playlists/{playlist}/songs` â€” tambah lagu ke playlist (position otomatis, cegah duplikat 422).
  - `DELETE /api/v1/playlists/{playlist}/songs/{song}` â€” hapus lagu dari playlist.
  - `PUT /api/v1/playlists/{playlist}/reorder` â€” reorder posisi lagu dalam DB transaction.
- Form Request: `StorePlaylistRequest`, `UpdatePlaylistRequest`.
- API Resource: `PlaylistResource` (nested songs via `whenLoaded`, `songs_count` via `whenCounted`).

### File yang dibuat/diubah
- `app/Http/Controllers/Api/PlaylistController.php` â€” baru
- `app/Http/Requests/StorePlaylistRequest.php` â€” baru
- `app/Http/Requests/UpdatePlaylistRequest.php` â€” baru
- `app/Http/Resources/PlaylistResource.php` â€” baru
- `routes/api.php` â€” dimodifikasi (tambah route playlists)

### Catatan
- Semua endpoint playlist cek `user_id === auth()->id()` secara manual (tidak pakai Policy agar tetap minimal).
- Reorder menerima array `songs: [{song_id, position}]` dan update dalam satu transaction.
- Total route sekarang: 33 (25 sebelumnya + 8 playlist).
- Siap lanjut ke **Stage 10: Modul Likes & Play History**.

---

## [Stage 8] - Endpoint Streaming Audio (HTTP Range Request) - 2026-07-09

### Ditambahkan
- Method `stream(Song $song)` di `SongController` â€” mendukung HTTP Range Request (206 Partial Content) untuk seek/scrub di audio player browser.
- Tanpa header Range: response 200 dengan full file + increment `play_count`.
- Dengan header Range: response 206 Partial Content dengan header `Content-Range`, `Accept-Ranges: bytes`.
- Return 404 JSON (format AGENTS.md) jika file audio tidak ditemukan di storage.
- Route `GET /api/v1/songs/{song}/stream` (publik, named route `songs.stream`).
- `SongResource` diupdate: `stream_url` sekarang menggunakan `route('songs.stream', $id)` bukan hardcode string.

### File yang dibuat/diubah
- `app/Http/Controllers/Api/SongController.php` â€” ditambahkan method `stream`
- `app/Http/Resources/SongResource.php` â€” dimodifikasi (`stream_url` pakai `route()` helper)
- `routes/api.php` â€” dimodifikasi (tambah route `songs/{song}/stream`)

### Catatan
- Range request mengembalikan 416 Range Not Satisfiable jika range invalid.
- `play_count` hanya di-increment saat request awal (tanpa Range header), bukan saat seek.
- Total route sekarang: 25 (4 auth + 5 genres + 5 artists + 5 albums + 5 songs + 1 stream).
- Siap lanjut ke **Stage 9: Modul Playlist**.

---

## [Stage 7] - Modul Songs (CRUD + Upload File Audio) - 2026-07-09

### Ditambahkan
- `SongController` (resource controller) di `app/Http/Controllers/Api/`.
- Form Request: `StoreSongRequest`, `UpdateSongRequest` â€” validasi file audio (mp3/wav/ogg, max 20MB).
- Endpoint index mendukung filter `?album_id=`, `?artist_id=`, `?genre_id=` dan pagination (20 per halaman) dengan meta info.
- Upload file audio ke `storage/app/public/songs`. File lama dihapus saat update/delete.
- `SongResource` dimodifikasi: `file_path` dihapus dari response publik, diganti dengan `stream_url` placeholder (`/api/v1/songs/{id}/stream`).
- Route resource di `routes/api.php`: `/api/v1/songs` â€” index/show publik, store/update/destroy middleware `['auth:sanctum', 'admin']`.

### File yang dibuat/diubah
- `app/Http/Controllers/Api/SongController.php` â€” baru
- `app/Http/Requests/StoreSongRequest.php` â€” baru
- `app/Http/Requests/UpdateSongRequest.php` â€” baru
- `app/Http/Resources/SongResource.php` â€” dimodifikasi (hapus file_path, tambah stream_url)
- `routes/api.php` â€” dimodifikasi (tambah route songs)

### Catatan
- `stream_url` mengarah ke placeholder `/api/v1/songs/{id}/stream` â€” endpoint streaming aktual akan dibuat di Stage 8.
- Response index menyertakan `meta` (current_page, last_page, per_page, total) untuk mendukung pagination di frontend.
- Total route sekarang: 24 (4 auth + 5 genres + 5 artists + 5 albums + 5 songs).
- Siap lanjut ke **Stage 8: Audio Streaming (HTTP Range Request)**.

---

## [Stage 6] - Modul Albums - 2026-07-09

### Ditambahkan
- `AlbumController` (resource controller) di `app/Http/Controllers/Api/`.
- Form Request: `StoreAlbumRequest`, `UpdateAlbumRequest`.
- API Resource: `AlbumResource` (nested artist, genre, songs via `whenLoaded`).
- `SongResource` dibuat juga karena `AlbumResource` mereferensikannya untuk nested songs pada endpoint show.
- Endpoint index mendukung filter query string `?artist_id=` dan `?genre_id=` (opsional).
- Endpoint show mengembalikan album beserta daftar lagu (eager load `songs.artist`, `songs.genre`).
- Upload `cover_image` ke `storage/app/public/albums`. Image lama dihapus saat update/delete.
- Route resource di `routes/api.php`: `/api/v1/albums` â€” index/show publik, store/update/destroy middleware `['auth:sanctum', 'admin']`.

### File yang dibuat/diubah
- `app/Http/Controllers/Api/AlbumController.php` â€” baru
- `app/Http/Requests/StoreAlbumRequest.php` â€” baru
- `app/Http/Requests/UpdateAlbumRequest.php` â€” baru
- `app/Http/Resources/AlbumResource.php` â€” baru
- `app/Http/Resources/SongResource.php` â€” baru (diperlukan oleh AlbumResource)
- `routes/api.php` â€” dimodifikasi (tambah route albums)

### Catatan
- `SongResource` dibuat di stage ini agar `AlbumResource` tidak error saat mereferensikan `SongResource::collection`. Resource ini akan digunakan kembali di stage Song nanti.
- Total route sekarang: 19 (4 auth + 5 genres + 5 artists + 5 albums).
- Siap lanjut ke **Stage 7: Modul Songs**.

---

## [Stage 5] - Modul Genres & Artists (Admin CRUD) - 2026-07-09

### Ditambahkan
- `GenreController` dan `ArtistController` (resource controller) di `app/Http/Controllers/Api/`.
- Form Request: `StoreGenreRequest`, `UpdateGenreRequest`, `StoreArtistRequest`, `UpdateArtistRequest`.
- API Resource: `GenreResource`, `ArtistResource`.
- Route resource di `routes/api.php`: `/api/v1/genres` dan `/api/v1/artists` â€” index/show publik, store/update/destroy middleware `['auth:sanctum', 'admin']`.
- Upload image Artist ke `storage/app/public/artists` via `Storage::disk('public')`. Image lama dihapus saat update/delete.
- Symlink storage dibuat (`php artisan storage:link`).

### File yang dibuat/diubah
- `app/Http/Controllers/Api/GenreController.php` â€” baru
- `app/Http/Controllers/Api/ArtistController.php` â€” baru
- `app/Http/Requests/StoreGenreRequest.php` â€” baru
- `app/Http/Requests/UpdateGenreRequest.php` â€” baru
- `app/Http/Requests/StoreArtistRequest.php` â€” baru
- `app/Http/Requests/UpdateArtistRequest.php` â€” baru
- `app/Http/Resources/GenreResource.php` â€” baru
- `app/Http/Resources/ArtistResource.php` â€” baru
- `routes/api.php` â€” dimodifikasi (tambah route genres & artists)

### Catatan
- Genre `name` validasi unique (update mengecualikan diri sendiri via route parameter).
- Artist image opsional (nullable), max 2MB, format: jpeg/png/jpg/gif/webp.
- Total route sekarang: 14 (4 auth + 5 genres + 5 artists).
- Siap lanjut ke **Stage 6: Modul Albums & Songs**.

---

## [Stage 4] - Autentikasi (Sanctum) & Role Middleware - 2026-07-09

### Ditambahkan
- `AuthController` di `app/Http/Controllers/Api/` dengan method: `register`, `login`, `logout`, `me`.
- `RegisterRequest` dan `LoginRequest` di `app/Http/Requests/` untuk validasi input.
- `AdminMiddleware` di `app/Http/Middleware/` â€” cek `role === 'admin'`, return 403 JSON jika bukan admin. Alias `admin` didaftarkan di Kernel.
- Route auth di `routes/api.php`: prefix `/api/v1/auth` â€” register, login (publik), logout & me (auth:sanctum).
- Semua response mengikuti format sukses/error AGENTS.md bagian 5.

### File yang dibuat/diubah
- `app/Http/Controllers/Api/AuthController.php` â€” baru
- `app/Http/Requests/RegisterRequest.php` â€” baru
- `app/Http/Requests/LoginRequest.php` â€” baru
- `app/Http/Middleware/AdminMiddleware.php` â€” baru
- `app/Http/Kernel.php` â€” dimodifikasi (tambah alias `admin`)
- `routes/api.php` â€” dimodifikasi (tambah route auth v1)

### Catatan
- Model `User` sudah memiliki trait `HasApiTokens` dan cast `password => hashed` dari Stage 3/bawaan Laravel.
- Migration Sanctum (`personal_access_tokens`) sudah dijalankan di Stage 2.
- Middleware `admin` sudah siap dipakai di stage berikutnya untuk proteksi endpoint CRUD admin.
- Siap lanjut ke **Stage 5: CRUD Genre/Artist/Album/Song**.

---

## [Stage 3] - Eloquent Models & Relasi - 2026-07-09

### Ditambahkan
- Modifikasi model `User`: tambah `avatar` & `role` ke `$fillable`, relasi `hasMany` ke Playlist, Like, PlayHistory. Password sudah di-cast `hashed` bawaan Laravel 10.
- Model baru: `Genre`, `Artist`, `Album`, `Song`, `Playlist`, `Like`, `PlayHistory` â€” masing-masing dengan `$fillable`, `$casts`, dan relasi Eloquent sesuai instruksi.
- Relasi `belongsToMany` pada `Songâ†”Playlist` melalui tabel pivot `playlist_song` dengan `withPivot('position')` dan `withTimestamps()`.

### File yang dibuat/diubah
- `app/Models/User.php` â€” dimodifikasi (fillable, relasi)
- `app/Models/Genre.php` â€” baru
- `app/Models/Artist.php` â€” baru
- `app/Models/Album.php` â€” baru
- `app/Models/Song.php` â€” baru
- `app/Models/Playlist.php` â€” baru
- `app/Models/Like.php` â€” baru
- `app/Models/PlayHistory.php` â€” baru

### Catatan
- `PlayHistory` model menggunakan `protected $table = 'play_history'` secara eksplisit karena nama tabel tidak mengikuti konvensi plural Laravel (`play_histories`).
- Semua model berhasil di-load dan diverifikasi tanpa error.
- Siap lanjut ke **Stage 4: Auth & Middleware**.

---

## [Stage 2] - Database Migration (9 Tabel) - 2026-07-09

### Ditambahkan
- Modifikasi migration `users` bawaan: tambah kolom `avatar` (string, nullable) dan `role` (enum: user/admin, default user).
- Migration baru untuk 8 tabel: `genres`, `artists`, `albums`, `songs`, `playlists`, `playlist_song`, `likes`, `play_history`.
- Semua foreign key constraint dan unique constraint sesuai instruksi.
- `php artisan migrate` berhasil â€” 12 migration (4 bawaan + 8 baru) sukses tanpa error.

### File yang dibuat/diubah
- `database/migrations/2014_10_12_000000_create_users_table.php` â€” dimodifikasi (tambah avatar, role)
- `database/migrations/2026_07_09_000001_create_genres_table.php` â€” baru
- `database/migrations/2026_07_09_000002_create_artists_table.php` â€” baru
- `database/migrations/2026_07_09_000003_create_albums_table.php` â€” baru
- `database/migrations/2026_07_09_000004_create_songs_table.php` â€” baru
- `database/migrations/2026_07_09_000005_create_playlists_table.php` â€” baru
- `database/migrations/2026_07_09_000006_create_playlist_song_table.php` â€” baru
- `database/migrations/2026_07_09_000007_create_likes_table.php` â€” baru
- `database/migrations/2026_07_09_000008_create_play_history_table.php` â€” baru

### Catatan
- Migration `playlist_song` memiliki unique constraint `(playlist_id, song_id)`.
- Migration `likes` memiliki unique constraint `(user_id, song_id)`.
- Instruksi menyebut `added_at` pada `playlist_song`, tetapi saya menggunakan `timestamps()` bawaan Laravel yang mencakup `created_at` (fungsi sama). Kolom `position` default 0 sesuai instruksi.
- Siap lanjut ke **Stage 3: Model & Relasi Eloquent**.

---

## [Stage 1] - Verifikasi Environment & Konfigurasi - 2026-07-09

### Ditambahkan
- Konfigurasi `.env` dan `.env.example` diperbaiki: `DB_DATABASE` diubah dari `laravel` menjadi `genjreng`.
- Laravel Sanctum v3.3 diinstall via Composer (`composer require laravel/sanctum`).
- Konfigurasi Sanctum di-publish (`config/sanctum.php` sudah ada, migration file Sanctum ter-copy ke `database/migrations/`).
- Config cache di-clear dan koneksi database diverifikasi berhasil.

### File yang dibuat/diubah
- `.env` â€” `DB_DATABASE=genjreng`
- `.env.example` â€” `DB_DATABASE=genjreng`
- `composer.json` â€” ditambahkan dependency `laravel/sanctum: ^3.3`
- `composer.lock` â€” diperbarui otomatis oleh Composer
- `config/sanctum.php` â€” sudah ada sebelumnya (SKIPPED saat publish)
- `database/migrations/2019_12_14_000001_create_personal_access_tokens_table.php` â€” migration Sanctum (belum dijalankan)

### Catatan
- Sanctum v4.x membutuhkan PHP ^8.2; proyek ini menggunakan PHP 8.1.10, sehingga Composer otomatis memilih v3.3.
- Migration Sanctum (`personal_access_tokens`) sudah ter-copy ke folder migrations tapi **belum dijalankan** sesuai instruksi.
- Koneksi database ke MySQL `genjreng` berhasil. Error "Migration table not found" wajar karena belum ada migration yang dijalankan.
- Siap lanjut ke **Stage 2: Migration**.

---

## [Stage 0] - Inisialisasi Proyek - 2026-07-09

### Ditambahkan
- Proyek Laravel default berhasil dibuat dengan nama `genjreng`.
- AGENTS.md dibuat sebagai pakem utama proyek.
- CHANGELOG.md (file ini) dibuat sebagai memori AI.

### File yang dibuat/diubah
- `AGENTS.md`
- `CHANGELOG.md`

### Catatan
- Environment terkonfirmasi: Laravel v10.50.2, PHP v8.1.10.
- Database: MySQL `genjreng`, user `root`, tanpa password.
- Belum ada migration, model, atau route yang dibuat.
- Siap lanjut ke **Stage 1: Verifikasi Environment & Konfigurasi**.
