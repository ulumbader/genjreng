# IMPLEMENTATION PLAN — Genjreng Local Artist Studio

- Status: Draft siap dikerjakan
- Lingkungan: localhost dengan Laragon
- Frontend: Next.js di folder genjreng_frd
- Backend: Laravel di folder genjreng
- Backend URL lokal: http://localhost:8001
- Frontend URL lokal: http://localhost:3000

---

## 1. Batasan utama

Plan ini khusus untuk pengembangan fitur di localhost.

Yang tetap dipakai:

- PHP 8.1.10.
- Laravel 10.50.2.
- MySQL Laragon.
- Apache Laragon.
- Laravel Sanctum bearer token seperti sekarang.
- Token frontend di localStorage seperti sekarang.
- Storage lokal Laravel pada storage/app/public.
- API tetap memakai prefix /api/v1.
- Struktur albums dan songs yang sudah ada.

Yang tidak dikerjakan sekarang:

- Deploy atau publish website ke internet.
- Upgrade PHP atau Laravel.
- Migrasi ke cloud, Docker, object storage, CDN, Redis, atau queue worker.
- FFmpeg, transcoding, malware scanner, HLS, atau pipeline media yang rumit.
- Perubahan autentikasi menjadi cookie SPA.
- API v2.
- Pembayaran, royalti, subscription, atau fitur label.

Peringatan:

- Karena versi dan dependency saat ini sengaja dipertahankan, aplikasi hanya digunakan di localhost.
- Jangan membuka Laragon ke internet, port forwarding, public tunnel, atau hosting sebelum security review dilakukan.
- Jangan menjalankan migrate:fresh atau migrate:refresh karena data lokal existing harus dipertahankan.

---

## 2. Tujuan pengembangan lokal

Target fitur:

1. User berfungsi sebagai Artist.
2. Artist dapat mengelola profil artist miliknya.
3. Artist dapat membuat dan mengelola album miliknya.
4. Artist dapat mengunggah, mengedit, dan menghapus musik miliknya.
5. Artist tidak dapat mengubah album atau musik milik artist lain.
6. Admin dapat mengelola seluruh user, artist, album, genre, dan musik.
7. Flow upload musik lebih ringkas dan ramah pengguna.
8. Semua fitur dapat diuji melalui localhost tanpa deployment.

---

## 3. Keputusan role

Untuk menghindari perubahan enum database yang tidak perlu:

- Nilai role user di database tetap user.
- Di UI, role user ditampilkan sebagai Artist.
- User dengan role user mendapatkan akses Artist Studio.
- User dengan role admin mendapatkan akses Admin Console dan seluruh konten.

Helper backend yang disarankan:

- User::isArtist() mengembalikan role === user.
- User::isAdmin() mengembalikan role === admin.

Tipe frontend tetap dapat memakai nilai user dan admin, tetapi label yang terlihat pengguna adalah Artist dan Admin.

Jika aplikasi nanti benar-benar akan dipublikasikan, penggantian nilai database user menjadi artist dapat direncanakan terpisah.

---

## 4. Ownership User dan Artist

Masalah saat ini:

- users dan artists belum memiliki relasi.
- Terdapat 6 user biasa dan 12 artist.
- Album dan song sudah mempunyai artist_id.
- Seluruh 177 song existing mempunyai album dan artist album yang konsisten.

Perubahan database minimum:

### Migration baru untuk artists

Tambahkan kolom:

- user_id nullable.
- Foreign key ke users.
- Unique index pada user_id.

Aturan:

- Satu user hanya memiliki satu profil artist.
- Satu artist maksimal dimiliki satu user.
- Artist legacy boleh memiliki user_id null dan tetap dikelola admin.
- Migration lama tidak diedit.

### Migration baru untuk users

Tambahkan:

- is_active boolean dengan default true.

Kegunaan:

- Admin dapat menonaktifkan user tanpa menghapus data.
- User nonaktif tidak dapat login atau memakai endpoint privat.

### Relasi model

User:

- hasOne Artist.

Artist:

- belongsTo User.
- hasMany Album.
- hasMany Song.

Album dan Song tetap menggunakan artist_id yang sudah ada.

---

## 5. Mapping data existing

Karena jumlah user dan artist tidak sama, mapping tidak dilakukan otomatis berdasarkan nama.

Langkah:

1. Backup database genjreng melalui Laragon atau mysqldump.
2. Jalankan migration penambahan user_id dan is_active.
3. Buat halaman Admin “Hubungkan User ke Artist”.
4. Admin memilih satu user dan satu artist dari dropdown.
5. Backend menolak jika user atau artist sudah terhubung.
6. User yang belum terhubung diarahkan ke onboarding sederhana.
7. Onboarding membuat profil artist baru memakai nama user sebagai nilai awal.
8. Artist tanpa user tetap terlihat dan dikelola Admin.

Jangan menghapus 12 artist existing ketika melakukan mapping.

---

## 6. Otorisasi backend

Middleware admin saja tidak cukup untuk ownership. Tambahkan Laravel Policy.

### ArtistPolicy

- view dan update: user memiliki artist tersebut atau user adalah admin.
- create: user belum memiliki artist atau user adalah admin.
- delete: hanya admin pada tahap lokal ini.

### AlbumPolicy

- create: user mempunyai profil artist aktif atau user adalah admin.
- update dan delete: album.artist.user_id sama dengan user.id atau user adalah admin.

### SongPolicy

- create: user mempunyai profil artist aktif atau user adalah admin.
- update dan delete: song.artist.user_id sama dengan user.id atau user adalah admin.

### Admin override

Gunakan Gate before:

- Jika user adalah admin, izinkan Policy untuk artist, album, dan song.

### Aturan controller

- Setiap store, update, dan destroy wajib memanggil authorize.
- Artist tidak boleh mengirim artist_id bebas.
- Untuk request Artist, backend mengambil artist_id dari request user yang sedang login.
- Untuk request Admin, artist_id dapat dipilih dari form admin.
- Saat membuat atau mengubah song, backend memastikan artist song sama dengan artist album.
- Jangan hanya mengandalkan artist_id yang dikirim frontend.

---

## 7. Route API lokal

API tetap /api/v1.

### Auth

Endpoint existing tetap digunakan:

- POST /api/v1/auth/register
- POST /api/v1/auth/login
- POST /api/v1/auth/logout
- GET /api/v1/auth/me

Perubahan:

- Register membuat User dan Artist dalam satu database transaction.
- Login menolak user dengan is_active false.
- Response auth/me menyertakan profil artist jika tersedia.

### Artist Studio

Tambahkan:

- GET /api/v1/studio/dashboard
- GET /api/v1/studio/profile
- PATCH /api/v1/studio/profile
- GET /api/v1/studio/albums
- POST /api/v1/studio/albums
- GET /api/v1/studio/albums/{album}
- PATCH /api/v1/studio/albums/{album}
- DELETE /api/v1/studio/albums/{album}
- GET /api/v1/studio/songs
- POST /api/v1/studio/songs
- GET /api/v1/studio/songs/{song}
- PATCH /api/v1/studio/songs/{song}
- DELETE /api/v1/studio/songs/{song}

Semua route memakai auth:sanctum dan Policy.

Endpoint Studio hanya mengembalikan data milik artist login.

### Admin User Management

Tambahkan:

- GET /api/v1/admin/users
- GET /api/v1/admin/users/{user}
- PATCH /api/v1/admin/users/{user}
- POST /api/v1/admin/users/{user}/activate
- POST /api/v1/admin/users/{user}/deactivate
- POST /api/v1/admin/users/{user}/assign-artist

Semua route memakai auth:sanctum dan middleware admin.

Admin tidak mengubah password user secara langsung.

### Admin Musik

CRUD admin existing tetap dipakai:

- Genre.
- Artist.
- Album.
- Song.

Controller memakai Policy supaya Admin tetap dapat mengelola semua konten.

---

## 8. Flow upload musik yang mudah

### Prinsip

- Artist tidak memilih Artist dari dropdown.
- Nama Artist diambil otomatis dari akun login.
- Artist memilih file audio lebih dulu.
- Duration dibaca otomatis oleh browser seperti implementasi sekarang.
- Track number disarankan otomatis.
- Cover album dipakai sebagai default cover lagu.
- Field lanjutan disembunyikan agar form tidak terasa penuh.
- Upload tetap memakai multipart/form-data ke Laravel lokal.

### Halaman Upload Musik

Route frontend:

- /studio/upload

Pilihan awal:

- Upload Single.
- Tambah Musik ke Album.

### Flow Upload Single

1. Artist memilih atau drop file audio.
2. Judul awal diambil dari nama file dan dapat diedit.
3. Duration dibaca otomatis.
4. Artist memilih genre.
5. Artist mengunggah cover.
6. Sistem membuat album bertipe single secara internal dengan judul yang sama.
7. Track number otomatis menjadi 1.
8. Artist menekan Simpan.
9. UI menampilkan progress upload.
10. Setelah berhasil, tampilkan tombol Lihat Lagu dan Upload Lagi.

Field yang terlihat:

- File audio.
- Judul.
- Genre.
- Cover.

Field yang tidak perlu ditanyakan:

- Artist.
- Duration manual.
- Track number.
- Album.

### Flow Tambah Musik ke Album

1. Artist memilih album miliknya.
2. Artist memilih atau drop file audio.
3. Judul diambil dari nama file.
4. Track number otomatis memakai nomor kosong berikutnya.
5. Genre otomatis mengikuti album dan dapat diubah melalui Pengaturan Lanjutan.
6. Cover lagu bersifat opsional; default memakai cover album.
7. Artist menekan Simpan.

Field utama:

- Album.
- File audio.
- Judul.

Pengaturan Lanjutan:

- Genre override.
- Track number manual.
- Cover lagu khusus.

### Upload banyak lagu

Bulk upload dikerjakan setelah single upload stabil:

1. Artist memilih album.
2. Artist drop beberapa file.
3. UI membuat daftar judul dari nama file.
4. Track number mengikuti urutan daftar.
5. Artist dapat reorder.
6. File diunggah satu per satu atau maksimal dua sekaligus.
7. Jika satu file gagal, hanya file tersebut yang diulang.

Bulk upload tidak menjadi blocker untuk tahap pertama.

---

## 9. Progress upload lokal

Fetch biasa tidak menyediakan progress upload yang mudah. Buat helper khusus:

- lib/upload.ts
- Menggunakan XMLHttpRequest.
- Mengirim Authorization Bearer token.
- Mengirim FormData.
- Menyediakan callback progress.
- Mendukung cancel.
- Mengubah error API menjadi ApiError yang sama dengan lib/api.ts.

UI progress:

- Nama file.
- Persentase.
- Ukuran yang sudah terkirim.
- Status Mengunggah, Berhasil, atau Gagal.
- Tombol Batal selama upload.
- Tombol Coba Lagi ketika gagal.

Jangan menutup modal atau menghapus form ketika upload gagal.

---

## 10. Konfigurasi upload Laragon

Ukuran maksimum backend saat ini 20 MB. Untuk development musik lokal, target awal dapat dinaikkan menjadi 100 MB per file.

Periksa konfigurasi PHP Laragon:

- upload_max_filesize = 100M
- post_max_size = 110M
- max_execution_time = 300
- max_input_time = 300

Setelah mengubah php.ini:

1. Restart Apache dari Laragon.
2. Pastikan phpinfo atau php --ini memakai file yang benar.
3. Samakan validasi Laravel max dengan limit PHP.

Validasi file backend:

- MP3, WAV, atau OGG seperti dukungan saat ini.
- Maksimum 100 MB.
- Cover JPEG, PNG, GIF, atau WebP.
- Cover maksimum 2 MB seperti sekarang.

Semua nilai limit disimpan dalam config agar frontend dan backend dapat menampilkan pesan yang sama.

---

## 11. Struktur frontend

### Navigasi Artist

Untuk role user, tampilkan menu:

- Artist Studio.
- Upload Musik.
- Album Saya.
- Musik Saya.
- Profil Artist.

Route:

- /studio
- /studio/upload
- /studio/albums
- /studio/albums/{id}
- /studio/songs
- /studio/profile

### Navigasi Admin

Pertahankan route admin existing dan tambahkan:

- /admin/users
- /admin/users/{id}

Menu Admin:

- Dashboard.
- Users.
- Genres.
- Artists.
- Albums.
- Songs.

### Komponen yang disarankan

- StudioDashboard.
- QuickMusicUpload.
- AudioDropzone.
- UploadProgress.
- AlbumPicker.
- CreateAlbumInline.
- SongAdvancedFields.
- MyAlbumsTable.
- MySongsTable.
- UserManagementTable.
- AssignArtistModal.

Jangan menambahkan seluruh flow baru ke app/admin/songs/page.tsx yang sudah besar. Pecah komponen upload ke folder components/studio.

---

## 12. UX yang wajib

- Mobile dan desktop tetap dapat digunakan.
- File dapat dipilih dengan tombol maupun drag-and-drop.
- Label menjelaskan format dan ukuran maksimum sebelum upload.
- Tombol Simpan disabled selama metadata audio masih dibaca.
- Loading, error, empty, dan success state tersedia.
- Error validasi muncul dekat field.
- Tidak memakai alert untuk error form.
- Konfirmasi delete menyebut nama album atau lagu.
- Upload progress tidak hanya memakai warna.
- Keyboard dapat mencapai seluruh input dan tombol.
- Artist tidak melihat ID database yang tidak berguna.
- Setelah upload sukses, halaman tidak kehilangan konteks album yang dipilih.

---

## 13. Tahapan implementasi

### Phase 0 — Backup dan pemeriksaan lokal

- Backup database genjreng.
- Catat jumlah user, artist, album, dan song.
- Pastikan frontend build dan backend test existing tetap lulus.
- Jangan mengubah versi PHP, Laravel, atau package.

Definition of done:

- Backup tersedia.
- Localhost frontend dan backend berjalan.
- Baseline test tercatat.

### Phase 1 — Relasi User dan Artist

- Migration artists.user_id.
- Migration users.is_active.
- Relasi model User dan Artist.
- Register membuat profil Artist.
- Auth me mengembalikan artist.
- Login menolak user nonaktif.
- Mapping user existing melalui Admin.

Definition of done:

- User baru otomatis memiliki Artist.
- Satu user tidak dapat memiliki dua Artist.
- Data Artist existing tidak terhapus.

### Phase 2 — Policy dan endpoint Studio

- ArtistPolicy.
- AlbumPolicy.
- SongPolicy.
- Admin Gate override.
- Endpoint /api/v1/studio.
- Query hanya data milik Artist login.
- Test ownership dan akses admin.

Definition of done:

- Artist A tidak dapat mengubah data Artist B.
- Admin tetap dapat mengubah semua data.
- Artist tidak dapat memalsukan artist_id.

### Phase 3 — Admin User Management

- Endpoint admin users.
- Halaman /admin/users.
- Detail user.
- Activate dan deactivate.
- Assign user ke Artist existing.
- Tampilkan jumlah album dan song milik user.

Definition of done:

- Admin mengelola user melalui UI.
- User nonaktif tidak dapat login.
- Admin dapat menghubungkan user existing dengan Artist.

### Phase 4 — Artist Studio

- Sidebar dan route Studio.
- Dashboard Artist.
- Profil Artist.
- Album Saya.
- Musik Saya.
- Edit dan delete dengan Policy.

Definition of done:

- User role user melihat label Artist.
- Artist hanya melihat data miliknya pada Studio.
- Loading, empty, dan error state tersedia.

### Phase 5 — Quick Upload Single

- Halaman /studio/upload.
- Audio dropzone.
- Auto title dari nama file.
- Auto duration.
- Auto album single.
- Auto track number.
- Upload progress dan cancel.
- Success state.

Definition of done:

- Artist dapat mengunggah single hanya dengan file, judul, genre, dan cover.
- Artist tidak memilih artist, album, duration, atau track number.
- Lagu tersimpan pada artist login.

### Phase 6 — Upload ke Album dan bulk upload

- Album picker.
- Create album inline.
- Auto next track number.
- Advanced fields.
- Multi-file queue.
- Retry per file.
- Reorder sebelum upload.

Definition of done:

- Artist dapat menambahkan musik ke album tanpa form panjang.
- Kegagalan satu file tidak mengulang file lain.

### Phase 7 — Polish dan verifikasi lokal

- Backend feature test.
- Frontend lint dan build.
- Test role Artist dan Admin.
- Test mobile dan keyboard.
- Test file mendekati batas ukuran.
- Update API.md dan CHANGELOG.md.

Definition of done:

- Seluruh acceptance checklist lokal lulus.
- Tidak ada deploy atau publish ke internet.

---

## 14. Test minimum

### Backend

- Register membuat User dan Artist.
- Login user aktif berhasil.
- Login user nonaktif ditolak.
- Artist hanya melihat album dan song miliknya.
- Artist tidak dapat update atau delete milik artist lain.
- Admin dapat update atau delete semua album dan song.
- Artist request tidak dapat mengganti artist_id.
- Album dan song artist harus konsisten.
- Upload invalid type ditolak.
- Upload terlalu besar ditolak.
- Delete menghapus file milik record yang tepat.

### Frontend

- Menu Artist muncul untuk role user.
- Menu Admin hanya muncul untuk role admin.
- Quick Upload Single membaca duration.
- Judul awal berasal dari nama file.
- Progress upload tampil.
- Cancel dan retry bekerja.
- Error 401, 403, 422, dan network tampil ramah.
- Album picker hanya memuat album milik Artist.
- Build tidak error.

---

## 15. Acceptance checklist localhost

- [ ] PHP tetap 8.1.10.
- [ ] Laravel tetap 10.50.2.
- [ ] Backend berjalan pada http://localhost:8001.
- [ ] Frontend berjalan pada http://localhost:3000.
- [ ] Tidak ada perintah deploy.
- [ ] Tidak ada migrate:fresh atau migrate:refresh.
- [ ] User baru otomatis memiliki profil Artist.
- [ ] User existing dapat dihubungkan ke Artist oleh Admin.
- [ ] Artist hanya dapat mengelola album sendiri.
- [ ] Artist hanya dapat mengelola lagu sendiri.
- [ ] Admin dapat mengelola semua user.
- [ ] Admin dapat mengelola semua artist, album, genre, dan lagu.
- [ ] Quick Upload Single berfungsi.
- [ ] Progress dan retry upload berfungsi.
- [ ] Backend test lulus.
- [ ] Frontend lint dan build lulus.
- [ ] API.md dan CHANGELOG.md diperbarui setiap phase.

---

## 16. Ditunda sampai ada keputusan publish

Hal berikut sengaja tidak masuk implementasi localhost sekarang:

- Upgrade PHP dan Laravel.
- Perbaikan dependency khusus deployment.
- Cookie-based authentication.
- Email verification dan password reset production.
- Admin MFA.
- Object storage.
- CDN.
- Redis.
- Queue worker.
- FFmpeg dan transcoding.
- Malware scanning.
- Monitoring production.
- Backup otomatis production.
- CI/CD deployment.
- Domain, HTTPS, CORS production, dan security headers.
- Load testing production.
- Terms, Privacy, copyright, dan takedown workflow.

Jika nanti ada keputusan untuk memublikasikan web, buat plan production terpisah berdasarkan kondisi kode terbaru. Jangan menjalankan plan production lama secara otomatis.

---

## 17. Urutan pengerjaan yang direkomendasikan

Mulai dari:

1. Phase 0 — Backup dan baseline.
2. Phase 1 — Relasi User dan Artist.
3. Phase 2 — Policy dan endpoint Studio.
4. Phase 3 — Admin User Management.
5. Phase 4 — Artist Studio.
6. Phase 5 — Quick Upload Single.

Phase 6 bulk upload dikerjakan setelah upload single terasa stabil dan mudah digunakan.

Fokus pertama bukan deployment, tetapi memastikan User benar-benar dapat bertindak sebagai Artist dengan aman di localhost.
