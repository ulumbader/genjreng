# IMPLEMENTATION PLAN - Personalisasi Rekomendasi Musik Beranda Genjreng

- Status: MVP Phase 0-5 selesai diimplementasikan dan diverifikasi
- Tanggal penyusunan: 2026-08-04
- Tanggal penyelesaian: 2026-08-04
- Phase ditunda: Phase 6 telemetry dan Phase 7 collaborative filtering
- Lingkungan target: localhost Laragon
- Frontend: Next.js di folder genjreng_frd
- Backend: Laravel di folder genjreng
- Backend URL lokal: http://localhost:8001
- Frontend URL lokal: http://localhost:3000
- Algoritma MVP: hybrid content-based recommendation dari implicit feedback
- Versi algoritma awal: hybrid-content-v1

Dokumen ini menggantikan plan Artist Studio yang sudah selesai. Perubahan pada plan ini hanya menambahkan personalisasi rekomendasi beranda; fitur Artist Studio, Admin, upload, autentikasi, player, likes, playlist, dan history yang sudah ada tidak boleh diregresikan.

---

## 1. Kondisi aplikasi saat ini

Beranda sekarang bersifat global dan sama untuk semua pengunjung:

- Genre diambil dari GET /api/v1/genres.
- Artist diambil dari GET /api/v1/artists.
- Album terbaru diambil dari GET /api/v1/albums?sort=release_date.
- Quick Play diambil dari GET /api/v1/songs?sort=play_count&per_page=10.
- app/page.tsx adalah Server Component publik.

Data yang sudah dapat dipakai sebagai sinyal personalisasi:

- likes: pilihan eksplisit user terhadap lagu.
- playlist_song: lagu yang sengaja dimasukkan user ke playlist.
- play_history: riwayat qualified play per user.
- songs.play_count: popularitas global.
- song, album, artist, dan genre: metadata content-based.
- created_at dan release_date: sinyal kebaruan.

Player saat ini baru mencatat play setelah lagu benar-benar didengar melewati ambang:

- Minimum 1 detik.
- Maksimum 10 detik.
- Untuk lagu pendek, maksimal setengah durasi lagu.

Karena itu, play_history lebih layak dipakai daripada sekadar klik tombol play.

Keterbatasan data sekarang:

- Interaksi user masih jarang dan terkonsentrasi pada sedikit akun.
- Belum ada sinyal dislike atau hide.
- Unlike menghapus like; tindakan itu belum tersimpan sebagai feedback negatif.
- Belum ada completion ratio atau skip reason di backend.
- Genre dan album dapat bernilai null pada data tertentu.
- Bearer token disimpan di localStorage sehingga Server Component tidak dapat langsung melakukan request privat atas nama user.
- Collaborative filtering belum layak dijadikan algoritma utama karena overlap interaksi antar-user masih terlalu kecil.

---

## 2. Tujuan

Target utama:

1. User login mendapatkan daftar lagu yang dipengaruhi likes, playlist, dan riwayat dengarnya sendiri.
2. User dengan selera berbeda mendapatkan ranking rekomendasi yang berbeda.
3. User baru tetap mendapatkan rekomendasi cold-start yang relevan, beragam, dan stabil.
4. Guest tetap dapat membuka beranda dengan konten populer yang sekarang.
5. Kegagalan endpoint rekomendasi tidak membuat genre, album, artist, atau playback di beranda ikut gagal.
6. Rekomendasi dapat dijelaskan dengan alasan singkat tanpa memperlihatkan skor internal atau data sensitif.
7. Hasil tidak monoton pada satu artist, album, atau genre.
8. Implementasi berjalan pada Laravel dan MySQL yang sekarang tanpa layanan AI eksternal.

Catatan:

- Personalisasi berarti ranking mengikuti profil user.
- Dua user dengan profil yang sangat mirip tetap boleh memperoleh banyak lagu yang sama.
- Sedikit deterministic exploration dipakai agar urutan tidak sepenuhnya identik dan katalog baru tetap mendapat kesempatan.

---

## 3. Ruang lingkup MVP

Yang dikerjakan:

- Satu endpoint rekomendasi privat untuk beranda.
- Pembentukan taste profile dari likes, playlist, dan qualified play.
- Hybrid scoring content affinity, popularity, freshness, dan exploration.
- Cold-start untuk user tanpa cukup interaksi.
- Diversity re-ranking dan deduplikasi.
- Cache terisolasi per user beserta invalidasi.
- Client island rekomendasi pada beranda.
- Loading, empty, fallback, error, logout, dan pergantian akun.
- Alasan rekomendasi yang aman untuk ditampilkan.
- Unit test, feature test, frontend test, dan smoke test.
- Dokumentasi API dan changelog.

Yang tidak dikerjakan pada MVP:

- Machine learning service terpisah.
- Python recommendation server.
- Vector database atau audio embedding.
- Collaborative filtering, matrix factorization, ALS, atau BPR.
- Redis, queue worker, cron training, atau data warehouse.
- Rekomendasi berbasis lirik atau analisis file audio.
- Iklan, sponsored ranking, pembayaran, atau deployment.
- Perubahan Sanctum bearer token menjadi cookie.
- Dislike, hide song, atau block artist.
- A/B testing dan telemetry impression tingkat produksi.

---

## 4. Keputusan algoritma

Nama algoritma MVP:

**Hybrid content-based recommender dengan implicit feedback, popularity/freshness blend, deterministic exploration, dan diversity re-ranking.**

Algoritma ini dipilih karena:

- Metadata genre, artist, dan album sudah tersedia.
- Likes, playlist, dan qualified play sudah tersedia per user.
- Dapat dibuat deterministik dan mudah diuji.
- Tidak memerlukan jumlah user besar.
- Bobot dapat diubah melalui config tanpa mengubah controller.
- Alasan rekomendasi dapat dijelaskan secara sederhana.

Collaborative filtering sengaja ditunda. Pada data yang sparse, collaborative filtering cenderung menghasilkan fallback populer yang sama, rekomendasi kosong, atau korelasi palsu.

---

## 5. Pembentukan taste profile

### 5.1 Bobot sinyal awal

Bobot default disimpan di config/recommendations.php:

| Sinyal | Bobot dasar | Makna |
|---|---:|---|
| Like | 5.0 | Preferensi eksplisit terkuat |
| Tambah ke playlist | 3.0 | Niat menyimpan dan mendengar ulang |
| Qualified play | 1.0 | Preferensi implisit |

Aturan:

- Satu lagu dapat menyumbang ke genre, artist, dan album.
- Repeated play diperhitungkan secara logaritmik atau dibatasi agar satu lagu tidak mendominasi profil.
- Kontribusi qualified play per lagu dibatasi setara maksimum lima play penuh.
- Unlike menghilangkan kontribusi like setelah cache diinvalidasi, tetapi tidak dihitung sebagai dislike.
- Reorder playlist tidak mengubah bobot; add dan remove playlist mengubah bobot.
- Lagu milik artist user sendiri tidak otomatis dikeluarkan. Jika didengar atau disukai, lagu itu diperlakukan seperti lagu lain.

### 5.2 Time decay

Interaksi baru lebih kuat daripada interaksi lama.

Rumus awal:

    decay = 2 ^ (-age_in_days / 30)

Artinya bobot qualified play berkurang setengah setiap 30 hari.

Untuk sinyal eksplisit:

- Like dan playlist memakai decay yang sama dengan floor 0,35.
- Preferensi eksplisit lama tidak hilang seluruhnya.
- Qualified play tidak memakai floor agar kebiasaan dengar lama dapat memudar.

Semua angka berada di config agar tuning tidak memerlukan perubahan algoritma.

### 5.3 Dimensi profil

TasteProfileBuilder menghasilkan:

- genre_affinity[genre_id]
- artist_affinity[artist_id]
- album_affinity[album_id]
- interacted_song_ids
- recently_played_song_ids beserta waktu terakhir
- distinct_signal_song_count
- top_genre
- top_artist
- profile_confidence

Nilai setiap dimensi dinormalisasi ke rentang 0 sampai 1 berdasarkan nilai tertinggi dalam profil user.

Fallback genre:

1. Gunakan genre lagu jika ada.
2. Jika genre lagu null, gunakan genre album jika ada.
3. Jika keduanya null, lagu tidak mendapat genre affinity tetapi tetap dapat dinilai lewat artist, album, popularity, freshness, dan exploration.

Semua relasi album dan genre wajib nullable-safe.

### 5.4 Confidence

Profil belum dianggap penuh hanya karena mempunyai satu interaksi.

Rumus awal:

    profile_confidence = min(1, distinct_signal_song_count / 5)

Interpretasi:

- 0 interaksi: cold-start penuh.
- 1 sampai 4 lagu berbeda: campuran personal dan cold-start.
- 5 atau lebih lagu berbeda: personalisasi penuh.

---

## 6. Candidate generation

Ranker tidak boleh selalu mengambil seluruh katalog ketika data nanti membesar.

CandidateProvider membuat union kandidat dari:

1. Lagu dalam genre dengan affinity tertinggi.
2. Lagu dari artist dengan affinity tertinggi.
3. Lagu dari album dengan affinity tertinggi.
4. Lagu populer global.
5. Lagu atau rilis baru.
6. Sampel exploration deterministik.

Konfigurasi awal:

- Maksimum candidate pool: 500 lagu.
- Jika katalog lebih kecil dari 500, seluruh lagu yang valid boleh menjadi kandidat.
- Hanya lagu yang masih ada dan mempunyai file_path valid yang dipakai.
- Kandidat di-load dengan artist, album, dan genre untuk mencegah N+1 query.
- ID kandidat dideduplikasi sebelum scoring.

Exploration tidak memakai random baru setiap render. Nilainya berasal dari hash stabil:

    user_id + song_id + tanggal_lokal + algorithm_version

Dengan demikian:

- Hasil stabil pada hari yang sama.
- User berbeda dapat memperoleh exploration order berbeda.
- Test dapat memakai tanggal yang dibekukan.

---

## 7. Scoring lagu

### 7.1 Personalized score

Setiap kandidat memperoleh komponen 0 sampai 1:

- G: genre affinity.
- A: artist affinity.
- B: album affinity.
- P: popularity global yang dinormalisasi dengan log1p(play_count).
- F: freshness dari release_date, fallback ke created_at.
- E: deterministic exploration.

Rumus awal:

    personalized_score =
        0.40 * G +
        0.30 * A +
        0.10 * B +
        0.10 * P +
        0.05 * F +
        0.05 * E

Popularity hanya 10 persen agar lagu populer tidak terus memperbesar keunggulannya sendiri.

### 7.2 Cold-start score

Untuk user tanpa sinyal:

    cold_start_score =
        0.55 * P +
        0.30 * F +
        0.15 * E

Cold-start tetap menggunakan seed user agar susunan discovery dapat berbeda, tetapi kualitas dasar tetap dijaga oleh popularity dan freshness.

### 7.3 Sparse-profile blend

Untuk profil tipis:

    blended_score =
        profile_confidence * personalized_score +
        (1 - profile_confidence) * cold_start_score

### 7.4 Recent-play penalty

Lagu tidak selalu dikeluarkan setelah pernah diputar, tetapi diturunkan sementara:

| Terakhir diputar | Penalti awal |
|---|---:|
| Kurang dari atau sama dengan 24 jam | 0.30 |
| Lebih dari 24 jam sampai 7 hari | 0.15 |
| Lebih dari 7 sampai 30 hari | 0.05 |
| Lebih dari 30 hari atau belum pernah | 0 |

Final score:

    final_score = max(0, blended_score - recent_play_penalty)

### 7.5 Recommendation reason

Reason dipilih dari faktor personal terkuat, bukan dari skor total mentah.

Reason code yang diizinkan:

- genre_affinity
- artist_affinity
- album_affinity
- liked_music
- playlist_affinity
- popular_now
- new_release
- discovery

Contoh label:

- Karena kamu sering mendengarkan Indie.
- Karena kamu menyukai Efek Rumah Kaca.
- Terinspirasi dari playlist kamu.
- Pilihan populer untuk memulai.
- Coba sesuatu yang baru.

API tidak mengirim:

- Nilai skor.
- Jumlah play pribadi.
- Isi histori mentah.
- Preferensi user lain.

---

## 8. Diversity re-ranking

Setelah sorting berdasarkan final score, lakukan greedy diversity re-ranking.

Aturan awal per section:

- Maksimum 2 lagu dari artist yang sama.
- Maksimum 3 lagu dari genre yang sama.
- Jangan menempatkan dua lagu dari album yang sama secara berurutan.
- Jangan mengulang song_id dalam section yang sama.
- Jangan mengulang song_id antar-section pada response yang sama.

Jika katalog tidak cukup, aturan dilonggarkan secara terurut:

1. Longgarkan larangan album berurutan.
2. Longgarkan batas genre.
3. Longgarkan batas artist.
4. Deduplikasi song_id tidak pernah dilonggarkan.

Bagian discovery memprioritaskan artist yang belum sering didengar, tetapi tidak memaksa lagu yang sangat tidak relevan.

---

## 9. Struktur section beranda

### Guest

Tidak memanggil endpoint privat.

Tetap menampilkan:

- Genre.
- Sedang Populer, menggantikan label Quick Play bila komponen direfaktor.
- Album Terbaru.
- Artist.

### User login dengan profil cukup

Urutan:

1. Dibuat Untukmu - 12 lagu dengan blended score tertinggi.
2. Karena Kamu Suka ... - 10 lagu berdasarkan top genre atau top artist.
3. Temukan Musik Baru - 10 lagu discovery dengan artist diversity lebih kuat.
4. Album Terbaru.
5. Artist.

### User login dengan profil tipis

- Judul utama: Pilihan Untukmu.
- Hasil merupakan sparse-profile blend.
- Subtitle menjelaskan bahwa rekomendasi akan membaik setelah user mendengar atau menyukai lebih banyak lagu.

### User baru

- Judul utama: Pilihan untuk Memulai.
- Strategi cold_start.
- Tidak ditampilkan sebagai error.
- Genre, album, dan artist global tetap tersedia.

Section yang tidak dapat diisi tidak boleh menghasilkan container kosong. Backend boleh menghilangkan section tersebut, dan frontend memakai popular fallback bila semua section kosong.

---

## 10. Desain backend

### 10.1 File yang disarankan

- config/recommendations.php
- app/Services/Recommendations/TasteProfileBuilder.php
- app/Services/Recommendations/CandidateProvider.php
- app/Services/Recommendations/SongRanker.php
- app/Services/Recommendations/DiversityReranker.php
- app/Services/Recommendations/HomeRecommendationService.php
- app/Http/Controllers/Api/RecommendationController.php
- app/Http/Resources/RecommendationItemResource.php
- app/Http/Resources/HomeRecommendationResource.php
- tests/Unit/Recommendations/*
- tests/Feature/HomeRecommendationTest.php

Controller harus tipis:

1. Ambil user dari request terautentikasi.
2. Panggil HomeRecommendationService.
3. Kembalikan Resource.

Controller tidak boleh berisi query scoring atau bobot hard-coded.

### 10.2 Route

Tambahkan di group auth:sanctum dan middleware active:

    GET /api/v1/recommendations/home

Aturan:

- Tidak menerima user_id dari query atau body.
- Selalu memakai request->user().
- Dapat diakses user dan admin yang aktif.
- Guest mendapat 401 bila memanggil langsung.
- Beranda guest tidak memanggil route ini.
- Terapkan rate limit yang wajar, misalnya 60 request per menit per user.

### 10.3 Feature flag

config/recommendations.php membaca:

- RECOMMENDATIONS_ENABLED
- RECOMMENDATIONS_ALGORITHM_VERSION
- RECOMMENDATIONS_CACHE_TTL
- Bobot dan limit yang mempunyai default aman.

Jika feature flag mati:

- Endpoint mengembalikan strategy popular_fallback dengan kontrak response yang sama.
- Frontend tetap berfungsi tanpa deploy ulang.

Jangan membaca env langsung dari service atau controller.

### 10.4 Database

MVP tidak membutuhkan tabel taste profile atau model training.

Sebelum menambah index:

1. Jalankan EXPLAIN pada query profile dan kandidat.
2. Inventarisasi index yang sudah ada.
3. Tambahkan hanya index yang benar-benar dibutuhkan melalui migration additive baru.

Index kandidat yang perlu dievaluasi:

- play_history(user_id, played_at)
- play_history(user_id, song_id, played_at)
- likes(user_id, created_at)

Aturan database:

- Jangan mengedit migration lama.
- Jangan memakai migrate:fresh atau migrate:refresh.
- Backup sebelum migration additive.
- Jalankan test pada genjreng_testing, bukan database utama.

---

## 11. Kontrak API

### GET /api/v1/recommendations/home

Auth: Sanctum bearer token.

Contoh response 200:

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
                    "name": "Contoh Artist"
                  },
                  "album": null,
                  "genre": {
                    "id": 2,
                    "name": "Indie"
                  }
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

Nilai strategy:

- personalized
- sparse_profile
- cold_start
- popular_fallback

Aturan response:

- Shape song memakai field lengkap dan nullable-safe seperti SongResource.
- Score internal tidak dikirim.
- request_id dipakai untuk log korelasi dan kesiapan telemetry berikutnya.
- Section key stabil; title dan subtitle dapat diterjemahkan di frontend bila kelak diperlukan.
- Cold-start dan popular fallback tetap response 200.

Error mengikuti kontrak API existing:

- 401 untuk token tidak ada atau tidak valid.
- 403 untuk akun nonaktif.
- 429 untuk rate limit.
- 500 hanya untuk kegagalan tak terduga; frontend wajib fallback.

API.md di genjreng dan genjreng_frd harus diperbarui identik ketika endpoint sudah dibuat.

---

## 12. Cache dan invalidasi

Gunakan Laravel Cache driver yang sudah tersedia; Redis tidak ditambahkan pada MVP.

Key:

    recommendations:home:{algorithm_version}:user:{user_id}

TTL awal:

- 10 menit.

Aturan:

- Cache selalu terpisah per user.
- Jangan menyimpan token atau response auth di cache.
- Jangan memakai satu key global untuk response personal.
- Cache payload setelah Resource-ready data dibangun atau simpan struktur domain yang aman dan konsisten.

Invalidasi key user dilakukan setelah:

- Toggle like.
- Menambah atau menghapus lagu dari playlist.
- Mencatat qualified play ke history.

Perubahan katalog admin:

- Tidak perlu menghapus seluruh cache dengan wildcard.
- TTL 10 menit menjadi batas staleness awal.
- Jika diperlukan, tambahkan catalog version ke key pada tahap hardening.

Kegagalan cache tidak boleh membuat endpoint gagal; service dapat menghitung ulang.

---

## 13. Desain frontend

### 13.1 Kendala autentikasi

app/page.tsx tetap Server Component publik karena token Sanctum berada di localStorage.

Jangan memindahkan token ke Server Component dan jangan mengubah pendekatan autentikasi.

Solusi:

- Pertahankan public server fetch sebagai fallback.
- Tambahkan client island khusus rekomendasi.
- Client island menunggu authStore selesai hydration.
- Setelah hydration dan token tersedia, panggil endpoint privat melalui lib/api.ts.

### 13.2 File yang disarankan

- components/home/HomeRecommendations.tsx
- components/home/RecommendationRail.tsx
- components/home/RecommendationSkeleton.tsx
- hooks/useHomeRecommendations.ts
- lib/recommendations.ts
- types/recommendation.ts
- app/page.tsx
- app/QuickPlaySection.tsx atau penggantinya yang reusable

Sebelum menulis kode Next.js, baca dokumentasi lokal yang relevan di node_modules/next/dist/docs sesuai AGENTS.md.

### 13.3 State machine

| Kondisi | Request rekomendasi | Tampilan |
|---|---:|---|
| Auth belum terhidrasi | Tidak | Skeleton dengan tinggi stabil |
| Guest | Tidak | Popular fallback dari Server Component |
| User login | Ya | Section personal |
| Cold-start | Ya | Pilihan untuk Memulai |
| Empty response | Ya | Popular fallback |
| Network atau 5xx | Ya | Popular fallback dan tombol Coba Lagi |
| 401 atau 403 | Ya | Bersihkan sesi, lalu guest fallback |
| Logout atau ganti akun | Batalkan request lama | Hapus hasil akun sebelumnya |

### 13.4 Perlindungan kebocoran antar-akun

- Hasil rekomendasi hanya disimpan di memori komponen, bukan localStorage.
- Request dikunci dengan user.id dan token saat request dimulai.
- Gunakan AbortController ketika user berubah, logout, atau komponen unmount.
- Response lama tidak boleh commit bila user aktif sudah berubah.
- Logout langsung menghapus section personal.
- Jangan sempat menampilkan data akun sebelumnya selama auth hydration.

lib/api.ts harus mendukung AbortSignal tanpa memecahkan call site existing.

### 13.5 Komponen rail

Refactor Quick Play menjadi komponen rail yang dapat dipakai ulang:

- Menerima title, subtitle, songs, dan optional reason.
- Mengubah items rekomendasi menjadi PlayerSong lengkap.
- Klik lagu menjalankan seluruh lagu pada rail sebagai queue.
- LikeButton dan AddToPlaylistButton tetap bekerja.
- album, genre, dan cover image diperlakukan nullable.
- Deduplikasi defensif berdasarkan song.id.

Jangan menggandakan implementasi player hanya untuk rekomendasi.

### 13.6 UX dan aksesibilitas

- Skeleton tidak menyebabkan layout shift besar.
- Loading container memakai aria-busy.
- Error atau fallback status yang penting memakai aria-live.
- Tombol Coba Lagi dapat dicapai keyboard dan mempunyai focus state.
- Reason bukan satu-satunya informasi untuk memahami card.
- Mobile memakai horizontal rail yang dapat digeser tanpa menutup kontrol player.
- Dark mode dan light mode harus terbaca.
- Liquid glass hanya pada layer dekoratif sesuai AGENTS.md.
- Tidak memakai alert atau console-only error.

---

## 14. Observability MVP

Tanpa menambah tabel analytics, backend menulis structured log minimum:

- request_id
- strategy
- algorithm_version
- cache_hit
- candidate_count
- section_count
- duration_ms

Jangan log:

- Token.
- Email.
- Riwayat lengkap.
- Daftar preferensi mentah.
- Response rekomendasi penuh.

Metrik lokal yang diperiksa:

- Waktu response cold dan warm.
- Jumlah query.
- Cache hit setelah request kedua.
- Duplicate rate.
- Artist dan genre coverage.
- Fallback rate pada skenario error yang disengaja.

Target performa awal pada katalog lokal:

- Candidate pool maksimal 500.
- Tidak ada N+1 query.
- Response warm seharusnya lebih cepat daripada cold.
- Endpoint tidak melakukan satu query per lagu.

Target waktu absolut dicatat setelah baseline; jangan mengarang SLA produksi dari laptop lokal.

---

## 15. Tahapan implementasi

Ikuti aturan satu phase per tugas. Setiap phase yang menyentuh kode wajib memperbarui CHANGELOG.md project terkait.

### Phase 0 - Baseline, backup, dan kontrak

Pekerjaan:

- Backup database utama sebelum migration apa pun.
- Catat jumlah likes, playlist item, play history, dan user aktif yang memiliki sinyal.
- Catat baseline backend test, frontend lint, unit test, type-check, dan build.
- Verifikasi genjreng_testing tetap terisolasi.
- Buat fixture dua user dengan preferensi genre berbeda dan satu user cold-start pada database testing.
- Bekukan keputusan response endpoint dan algorithm_version.
- Jalankan EXPLAIN untuk menentukan apakah index tambahan diperlukan.

Definition of done:

- Tidak ada data utama yang terhapus.
- Baseline dan backup tercatat.
- Fixture deterministik tersedia hanya untuk test.
- Kontrak API tidak ambigu.
- Tidak ada migration lama yang diedit.

### Phase 1 - Recommendation engine murni

Pekerjaan:

- Buat config/recommendations.php.
- Buat TasteProfileBuilder.
- Buat CandidateProvider.
- Buat SongRanker dengan time decay, confidence blend, dan repeat penalty.
- Buat DiversityReranker.
- Gunakan Clock atau parameter waktu yang dapat dibekukan pada test.
- Tambahkan unit test untuk setiap komponen algoritma.

Definition of done:

- Bobot tidak hard-coded di controller.
- User dengan preferensi berbeda menghasilkan ranking berbeda pada fixture.
- Cold-start deterministik.
- Nullable album dan genre tidak menyebabkan error.
- Popularity tidak mengalahkan seluruh content affinity.
- Diversity constraints lulus unit test.

### Phase 2 - Endpoint, Resource, dan cache

Pekerjaan:

- Buat HomeRecommendationService.
- Buat Controller dan Resource.
- Tambahkan GET /api/v1/recommendations/home.
- Tambahkan feature flag.
- Tambahkan cache per user.
- Invalidasi pada like, playlist add/remove, dan qualified play.
- Tambahkan structured logging.
- Buat migration index additive hanya jika Phase 0 membuktikan kebutuhannya.
- Tambahkan feature test endpoint, auth, cache isolation, dan invalidasi.

Definition of done:

- Endpoint tidak menerima user_id.
- Guest ditolak 401.
- User aktif menerima response sesuai kontrak.
- User cold-start menerima 200, bukan error.
- Cache user A tidak pernah dipakai user B.
- Like atau qualified play membuat response berikutnya dihitung ulang.
- Tidak ada N+1 query.

### Phase 3 - Client island beranda

Pekerjaan:

- Tambahkan types dan parser recommendation response.
- Tambahkan hook useHomeRecommendations.
- Tambahkan HomeRecommendations, RecommendationRail, dan skeleton.
- Pertahankan public server fallback.
- Refactor Quick Play agar reusable tanpa merusak player.
- Tambahkan AbortController dan stale-response guard.
- Tangani guest, cold-start, empty, 401, 403, 429, network, dan 5xx.
- Pastikan queue, like, dan add-to-playlist tetap bekerja.

Definition of done:

- Guest tidak memanggil endpoint privat.
- User login fetch sekali setelah auth selesai hydration.
- Beranda tidak menampilkan flash data akun sebelumnya.
- Kegagalan rekomendasi tidak menggagalkan bagian beranda lain.
- Klik rekomendasi membentuk queue rail yang benar.
- Logout dan ganti akun membersihkan rekomendasi lama.

### Phase 4 - Hardening frontend dan integrasi

Pekerjaan:

- Tambahkan unit test parser, dedupe, queue mapping, dan fallback state.
- Uji race login A, logout, lalu login B.
- Uji response lambat yang selesai setelah user berubah.
- Uji relasi nullable.
- Uji mobile, desktop, keyboard, dark mode, dan light mode.
- Uji backend mati, timeout, 401, 403, 429, dan malformed response.
- Pastikan AppShell, authStore, playerStore, dan likedStore tidak diregresikan.

Definition of done:

- Tidak ada hasil personal lintas akun.
- Tidak ada blank page akibat recommendation error.
- Status loading dan error aksesibel.
- Playback dan qualified play tetap berfungsi.
- Frontend lint tidak mempunyai error.
- Type-check, unit test, dan production build lulus.

Catatan test:

- Gunakan node:test untuk helper murni agar tidak menambah package pada MVP.
- Component runner atau Playwright dapat direncanakan terpisah jika automated DOM/E2E test diperlukan.
- Jangan memasang dependency test baru tanpa alasan eksplisit dan catatan CHANGELOG.

### Phase 5 - Evaluasi lokal, tuning, dan dokumentasi

Pekerjaan:

- Jalankan skenario user Rock, user Jazz, user campuran, dan user cold-start.
- Bandingkan top result dan reason.
- Periksa diversity dan repeat penalty.
- Ukur query count, waktu cold, waktu warm, dan cache hit.
- Tuning hanya melalui config dan catat nilai final.
- Aktifkan feature flag setelah semua gate lulus.
- Perbarui API.md backend dan frontend secara identik.
- Perbarui CHANGELOG.md backend dan frontend.
- Dokumentasikan cara mematikan fitur tanpa rollback kode.

Definition of done:

- Dua fixture dengan preferensi berbeda mempunyai urutan top recommendation berbeda.
- Genre dominan masing-masing muncul secara masuk akal pada hasil atas.
- User baru mendapat daftar nonduplikat selama katalog mencukupi.
- Guest fallback tetap sama baik saat flag aktif maupun mati.
- Semua test dan smoke test lulus.
- Dokumentasi sesuai implementasi aktual.

### Phase 6 - Telemetry dan eksperimen, ditunda setelah MVP

Hanya dikerjakan setelah keputusan eksplisit:

- Tambahkan event impression, play_click, dan qualified_play dengan request_id.
- user_id selalu diturunkan dari token, bukan body.
- Impression dicatat sekali setelah rail benar-benar terlihat.
- Tambahkan recommendation context opsional pada PlayerSong.
- Metrik utama: qualified-play rate per impression.
- Metrik sekunder: like rate, skip awal, catalog coverage, diversity, dan fallback rate.
- Assignment eksperimen stabil dilakukan backend, bukan random browser.
- Buat retention dan cleanup policy sebelum menyimpan event jangka panjang.

Phase ini tidak menjadi blocker personalisasi v1.

### Phase 7 - Collaborative filtering, ditunda sampai data cukup

Evaluasi item-to-item collaborative filtering hanya jika:

- Banyak user aktif mempunyai sedikitnya beberapa interaksi bermakna.
- Terdapat overlap lagu antar-user yang cukup.
- Coverage bukan hanya berasal dari satu atau dua akun.
- Telemetry menunjukkan content-based sudah stabil tetapi discovery masih terbatas.

Kandidat algoritma berikutnya:

- Item-to-item co-occurrence dengan cosine atau Jaccard similarity.
- Implicit ALS atau BPR bila volume data benar-benar memerlukan training offline.

Hasil collaborative tidak menggantikan seluruh sistem. Ia menjadi satu komponen baru dalam hybrid score dan tetap melalui popularity guardrail serta diversity re-ranking.

---

## 16. Test minimum backend

### Unit test

- Like mempunyai pengaruh lebih besar daripada satu qualified play.
- Playlist mempunyai pengaruh lebih besar daripada satu qualified play.
- Time decay mengutamakan interaksi baru.
- Like dan playlist lama tetap mempunyai floor.
- Repeated play dibatasi.
- Genre affinity, artist affinity, dan album affinity dinormalisasi.
- Genre lagu fallback ke genre album.
- Album dan genre null aman.
- Confidence 0 menghasilkan cold-start.
- Confidence parsial menghasilkan blend.
- Confidence penuh mengutamakan personalized score.
- Recent-play penalty sesuai rentang waktu.
- Exploration stabil untuk user, tanggal, dan versi yang sama.
- Exploration dapat berbeda untuk user berbeda.
- Diversity membatasi artist dan genre.
- Deduplikasi tidak pernah dilonggarkan.
- Reason code sesuai faktor dominan.

### Feature test

- Endpoint membutuhkan auth.
- User nonaktif tidak dapat mengakses endpoint.
- Endpoint selalu memakai user login.
- Parameter user_id palsu diabaikan atau ditolak.
- User A dan B tidak berbagi cache.
- User dengan sinyal berbeda mendapat ranking berbeda.
- User baru mendapat strategy cold_start.
- Like toggle menginvalidasi cache.
- Playlist add/remove menginvalidasi cache.
- Qualified play menginvalidasi cache.
- Song atau relasi nullable tetap terserialisasi.
- Response tidak mengandung score atau data user lain.
- Feature flag mati menghasilkan popular_fallback.
- Rate limit mengembalikan 429.
- Query count tidak tumbuh linear terhadap jumlah lagu hasil.

---

## 17. Test minimum frontend

### Unit

- Parser menerima seluruh strategy.
- Parser menolak shape rusak dan beralih ke fallback.
- Deduplikasi song stabil.
- Nullable album, genre, dan cover aman.
- Recommendation item dipetakan ke PlayerSong dengan benar.
- Popular fallback dipilih untuk guest, empty, dan error.
- Response lama tidak dapat commit setelah identity key berubah.

### Integrasi manual localhost

- Guest melihat Sedang Populer tanpa request rekomendasi privat.
- User dengan history melihat Dibuat Untukmu.
- User baru melihat Pilihan untuk Memulai.
- User A logout lalu User B login tanpa flash rekomendasi A.
- Network backend dimatikan sementara; beranda lain tetap tampil.
- Retry berhasil mengganti fallback dengan rekomendasi.
- Klik lagu memainkan queue section yang benar.
- Like dan playlist tetap berfungsi dari card rekomendasi.
- Qualified play tetap tercatat setelah ambang existing.
- Mobile, desktop, dark, light, keyboard, dan screen-reader labels diperiksa.

### Gate

- npm run lint
- npm test
- npx tsc --noEmit --incremental false
- npm run build
- php artisan test pada genjreng_testing
- php artisan route:list --path=api
- Smoke test HTTP localhost

---

## 18. Acceptance checklist

- [x] Tidak ada migrate:fresh atau migrate:refresh.
- [x] Tidak ada migration additive yang diperlukan; backup pra-migration baru tidak dijalankan.
- [x] Database testing terisolasi dari database utama.
- [x] Guest tidak memanggil endpoint rekomendasi privat.
- [x] User login menerima rekomendasi setelah auth hydration selesai.
- [x] Endpoint tidak menerima atau mempercayai user_id dari client.
- [x] Likes memengaruhi profil user.
- [x] Playlist memengaruhi profil user.
- [x] Qualified play memengaruhi profil user.
- [x] Interaksi baru lebih kuat daripada qualified play lama.
- [x] User dengan preferensi berbeda mendapat ranking berbeda.
- [x] User cold-start mendapat hasil nonduplikat dan beragam.
- [x] Hasil stabil untuk user dan hari yang sama.
- [x] Deterministic exploration dapat memberi variasi antar-user.
- [x] Popularity tidak mendominasi seluruh ranking.
- [x] Maksimum artist dan genre per section diterapkan saat katalog mencukupi.
- [x] Tidak ada duplicate song dalam satu response.
- [x] Album dan genre null tidak menyebabkan error.
- [x] Score internal dan data user lain tidak dikirim ke frontend.
- [x] Cache terisolasi per user.
- [x] Like, playlist, dan qualified play menginvalidasi cache user terkait.
- [x] Logout atau ganti akun menghapus rekomendasi lama.
- [x] Kegagalan rekomendasi tidak menjatuhkan bagian beranda lain.
- [x] Queue player dari recommendation rail berfungsi.
- [x] Mobile, desktop, dark mode, light mode, dan keyboard lulus pemeriksaan.
- [x] Backend test lulus.
- [x] Frontend lint, test, type-check, dan build lulus.
- [x] Kedua API.md diperbarui identik.
- [x] Kedua CHANGELOG.md diperbarui sesuai phase yang dikerjakan.
- [x] Feature flag dapat mengembalikan beranda ke popular fallback.

---

## 19. Risiko dan mitigasi

| Risiko | Mitigasi |
|---|---|
| Data interaksi terlalu sedikit | Confidence blend dan cold-start |
| Popularity feedback loop | Bobot popularity hanya 10 persen saat personal penuh |
| Echo chamber | Freshness, exploration, dan discovery section |
| Satu artist memenuhi seluruh hasil | Diversity re-ranking |
| History lama mendominasi | Time decay dan repeat cap |
| Lagu baru tidak pernah muncul | Freshness dan deterministic exploration |
| Cache tertukar antar-user | Key selalu memuat user_id dan algorithm_version |
| Hasil akun lama muncul setelah logout | AbortController, identity guard, state in-memory |
| Endpoint lambat saat katalog tumbuh | Candidate pool terbatas, eager load, EXPLAIN, cache |
| Nullable relation menyebabkan crash | Fallback genre dan serializer/frontend nullable-safe |
| Recommendation API gagal | Public popular fallback dipisahkan dari request privat |
| Bobot sulit dituning | Semua bobot dan threshold berada di config |
| Collaborative memberi hasil palsu | Ditunda sampai overlap data cukup |

---

## 20. Urutan pengerjaan yang direkomendasikan

1. Phase 0 - Baseline, backup, fixture, dan kontrak.
2. Phase 1 - Recommendation engine murni beserta unit test.
3. Phase 2 - Endpoint, cache, invalidasi, dan feature test.
4. Phase 3 - Client island dan recommendation rail.
5. Phase 4 - Hardening state, fallback, aksesibilitas, dan integrasi.
6. Phase 5 - Evaluasi lokal, tuning, dokumentasi, dan aktivasi flag.

Phase 6 telemetry dan Phase 7 collaborative filtering tidak dijalankan otomatis.

Fokus pertama adalah rekomendasi yang:

- Aman antar-akun.
- Relevan dari data yang sudah tersedia.
- Tetap baik untuk user baru.
- Dapat dijelaskan.
- Tidak merusak beranda ketika service gagal.
- Dapat dimatikan dengan cepat melalui feature flag.
