# CHANGELOG.md — Genjreng Frontend

Dokumen ini adalah **ingatan** AI agent (Codex) untuk proyek genjreng_frd. Setiap kali sebuah stage selesai dikerjakan, WAJIB tambahkan entry baru di **paling atas** file ini.

Format entry mengikuti AGENTS.md bagian 8. Jangan menghapus entry lama. Baca seluruh isi file ini dan API.md sebelum memulai stage baru.

---

## [Phase 5] - Dokumentasi dan Evaluasi Lokal Rekomendasi - 2026-08-04

### Ditambahkan

- Kontrak `GET /api/v1/recommendations/home`, strategy, section key, reason code, nullability, rate limit, cache, konfigurasi, dan prosedur feature flag off.
- Smoke test production lokal untuk guest dan user terautentikasi, viewport desktop/mobile, dark/light, serta navigasi dan aktivasi tombol rail dengan keyboard.

### File yang dibuat/diubah

- `API.md`, `IMPLEMENTATIONPLAN.md`, `CHANGELOG.md`

### Catatan

- `API.md` frontend dan backend byte-identik dengan SHA-256 `3843A10B5AF0F13BB7698FD16999F6EE9D72EFB372D09A5E3E92070050DC8C5D`.
- Guest menampilkan `Sedang Populer` tanpa request privat; user terautentikasi menampilkan `Dibuat Untukmu` dengan satu request rekomendasi.
- Fitur dapat dimatikan melalui `RECOMMENDATIONS_ENABLED=false`; endpoint tetap memakai kontrak yang sama dengan strategy `popular_fallback`.
- Gate terintegrasi final: 68 test/674 assertion backend dan Pint 33 file terkait lulus; database utama tetap 3 like, 2 item playlist, dan 89 play history tanpa migration baru.

---

## [Phase 4] - Hardening Frontend Rekomendasi - 2026-08-04

### Ditambahkan

- Unit test `node:test` untuk parser seluruh strategy, malformed response, dedupe stabil, mapping queue, relasi nullable, fallback, stale identity, pagination sequential, lock like, dan owner qualified play.
- Test API client untuk memastikan `AbortSignal` dan bearer token hasil capture diteruskan ke `fetch`.
- Timeout 15 detik, retry aksesibel, status `aria-live`, focus state, reduced-motion, serta guard queue lintas rail.
- Guard lintas-akun untuk rekomendasi, state like, playlist picker, queue privat, dan qualified-play; API memakai token runtime ketika storage browser tidak tersedia.
- Hydration like sequential mengikuti metadata backend, optimistic toggle dikoaleskan per token dan lagu, serta membership lama disembunyikan sampai identity baru selesai hydration.

### File yang dibuat/diubah

- `lib/recommendations.test.ts`, `lib/api.test.ts`, `package.json`
- `lib/asyncKeyLock.ts`, `lib/listeningQualification.ts`, `lib/sequentialPagination.ts`, `lib/likedState.ts`
- `hooks/useHomeRecommendations.ts`, `components/home/RecommendationRail.tsx`
- `components/AppShell.tsx`, `components/AudioEngine.tsx`, `components/LikeButton.tsx`, `components/AddToPlaylistButton.tsx`
- `store/authStore.ts`, `store/likedStore.ts`, `store/playerStore.ts`, `CHANGELOG.md`

### Catatan

- Logout sekarang menghapus state lokal sebelum request revokasi token selesai; request logout tetap memakai token yang dicapture.
- Verifikasi akhir: 39 test lulus, lint 0 error dengan 26 warning `<img>` existing, type-check lulus, production build 24 halaman lulus, dan smoke HTTP frontend/backend menghasilkan 200.

---

## [Phase 3] - Client Island Rekomendasi Beranda - 2026-08-04

### Ditambahkan

- Client island yang menunggu hydration auth, tidak meminta endpoint privat untuk guest, dan memakai lagu populer hasil Server Component sebagai fallback.
- Parser runtime murni untuk kontrak rekomendasi, normalisasi section, dedupe lintas section, dan mapping `PlayerSong` nullable-safe.
- Rail horizontal reusable dengan reason, queue per section, play/pause, like, tambah ke playlist, skeleton stabil, serta tampilan mobile/desktop dan dark/light berbasis token desain.
- AbortController, token/user identity lock, stale-response guard, pembersihan payload akun lama, penanganan 401/403, 429, network, 5xx, empty, dan response malformed.

### File yang dibuat/diubah

- `types/recommendation.ts`, `lib/recommendations.ts`
- `hooks/useHomeRecommendations.ts`
- `components/home/HomeRecommendations.tsx`, `RecommendationRail.tsx`, `RecommendationSkeleton.tsx`
- `app/page.tsx`, `app/QuickPlaySection.tsx`
- `lib/api.ts`, `store/authStore.ts`

### Catatan

- `app/page.tsx` tetap Server Component publik; bearer token tidak pernah dipindahkan ke server.
- Hasil personal hanya berada dalam state memori client island dan tidak dipersist ke localStorage.

---

## [Phase 0] - Baseline Frontend Rekomendasi - 2026-08-04

### Ditambahkan

- Baseline sebelum perubahan untuk unit test, lint, type-check, production build, dan versi framework.
- Kontrak frontend dibekukan ke `hybrid-content-v1` serta empat strategy yang ditetapkan implementation plan.

### File yang dibuat/diubah

- `CHANGELOG.md`

### Catatan

- Baseline: Next.js 16.2.10; 23 test lulus; lint 0 error dengan 27 warning `<img>` existing; type-check dan production build lulus.
- Tidak ada package baru, perubahan database, migration, atau data utama dari pekerjaan frontend.

---

## [Phase 7] - Polish dan Verifikasi Artist Studio Lokal - 2026-08-04

### Ditambahkan

- Script test frontend untuk seluruh helper existing dan helper upload baru.
- Dialog focus trap, restore focus, scroll lock, Escape, serta konfirmasi bernama untuk aksi destruktif.
- Dokumentasi API Studio/Admin Users dan catatan hasil implementasi localhost.

### File yang dibuat/diubah

- `package.json`, `components/Modal.tsx`, `components/ConfirmDialog.tsx`
- `API.md`, `IMPLEMENTATIONPLAN.md`, `CHANGELOG.md`, `../README.md`

### Catatan

- ESLint lulus tanpa error, TypeScript lulus, 23 unit test lulus, dan production build membentuk 24 route.
- Warning `<img>` yang tersisa tidak memblokir build dan mengikuti pola media existing.
- Tidak ada deploy atau publish ke internet.

---

## [Phase 6] - Upload Album dan Bulk Queue - 2026-08-04

### Ditambahkan

- Album picker milik Artist, pembuatan album inline, genre/track/cover lanjutan, dan auto next-track.
- Multi-file queue dengan maksimum dua upload paralel, reorder sebelum mulai, cancel, dan retry per file.
- Validasi lokal per item agar satu file gagal tidak mengulang file yang sudah berhasil.

### File yang dibuat/diubah

- `components/studio/upload/AlbumPicker.tsx`, `CreateAlbumInline.tsx`, `SongAdvancedFields.tsx`
- `components/studio/upload/QuickMusicUpload.tsx`, `UploadProgress.tsx`
- `lib/uploadQueue.ts`, `lib/uploadQueue.test.ts`, `types/upload.ts`

### Catatan

- Konteks album tetap dipertahankan setelah upload dan Artist tidak pernah memilih atau mengirim `artist_id`.

---

## [Phase 5] - Quick Upload Single - 2026-08-04

### Ditambahkan

- Halaman `/studio/upload` dengan dropzone/tombol file, judul otomatis, pembacaan duration, genre, dan cover.
- Helper XMLHttpRequest dengan bearer token, progress byte/persen, cancel, timeout, network error, dan `ApiError` seragam.
- Success state dengan aksi Lihat Lagu dan Upload Lagi tanpa menghilangkan form ketika gagal.

### File yang dibuat/diubah

- `app/studio/upload/page.tsx`, `app/studio/upload/loading.tsx`
- `components/studio/upload/AudioDropzone.tsx`, `QuickMusicUpload.tsx`, `UploadProgress.tsx`
- `lib/audioMetadata.ts`, `lib/upload.ts`, `lib/upload.test.ts`, `lib/uploadUtils.ts`, `lib/uploadUtils.test.ts`

### Catatan

- Format dan ukuran maksimum ditampilkan dari response `/studio/dashboard`, bukan angka terpisah di flow upload.

---

## [Phase 4] - Artist Studio Responsif - 2026-08-04

### Ditambahkan

- Dashboard, onboarding profil, Album Saya, detail/edit/delete album, dan Musik Saya dengan edit/delete.
- Navigasi Studio lima link pada desktop dan satu tab Studio plus subnav responsif pada mobile.
- Loading, empty, error, success, pagination, pencarian, dan konfirmasi yang menyebut nama resource.

### File yang dibuat/diubah

- `app/studio/**`, selain file upload yang dicatat pada Phase 5-6
- `components/studio/StudioDashboard.tsx`, `StudioNav.tsx`, `ArtistProfileForm.tsx`
- `components/studio/MyAlbumsTable.tsx`, `MySongsTable.tsx`, serta modal edit
- `components/Sidebar.tsx`, `components/BottomTabBar.tsx`, `lib/useRequireArtist.ts`, `types/studio.ts`

### Catatan

- Payload Studio tidak mengirim `artist_id` atau `user_id`; backend tetap menjadi sumber otorisasi.

---

## [Phase 3] - Admin User Management - 2026-08-04

### Ditambahkan

- Halaman list/detail user dengan filter, pagination, edit nama/email, activate/deactivate, dan jumlah katalog.
- Modal untuk menghubungkan user existing dengan Artist legacy yang masih tersedia.
- Subnav Admin berisi Dashboard, Users, Genres, Artists, Albums, dan Songs.

### File yang dibuat/diubah

- `app/admin/layout.tsx`, `app/admin/users/**`, `app/admin/page.tsx`
- `components/admin/AdminNav.tsx`, `AssignArtistModal.tsx`, `UserManagementTable.tsx`
- `types/adminUser.ts`, `components/ConfirmDialog.tsx`

### Catatan

- UI tidak menawarkan assignment Artist kepada akun Admin; konflik backend tetap ditampilkan sebagai error form/dialog.

---

## [Phase 2] - Guard dan Kontrak Ownership Frontend - 2026-08-04

### Ditambahkan

- Guard Artist/Admin yang menunggu rehidrasi auth sebelum redirect dan memuat ulang `/auth/me` bila diperlukan.
- Penanganan ramah untuk error upload `401`, `403`, `422`, network, timeout, dan cancel.
- Export base URL dan pembacaan bearer token bersama untuk fetch dan XMLHttpRequest.

### File yang dibuat/diubah

- `lib/useRequireArtist.ts`, `lib/useRequireAdmin.ts`, `lib/useRequireAuth.ts`
- `lib/api.ts`, `store/authStore.ts`

### Catatan

- Guard frontend hanya untuk UX; Policy Laravel tetap menjadi batas keamanan ownership.

---

## [Phase 1] - Auth User sebagai Artist - 2026-08-04

### Ditambahkan

- Tipe auth memuat `is_active` dan profil `artist`, termasuk normalisasi state lama dari localStorage.
- Label role `user` ditampilkan sebagai Artist pada profil dan area pengelolaan.
- User legacy tanpa profil diarahkan ke onboarding Profil Artist.

### File yang dibuat/diubah

- `store/authStore.ts`, `app/profile/page.tsx`
- `lib/useRequireArtist.ts`, `types/studio.ts`

### Catatan

- Nilai role API/database tetap `user`; tidak ada perubahan enum atau autentikasi bearer token.

---

## [Phase 0] - Backup dan Baseline Artist Studio - 2026-08-04

### Ditambahkan

- Baseline lint, type-check, unit test, production build, dan inventaris route sebelum perubahan.
- Verifikasi koneksi frontend `:3000` ke API Apache Laragon `:8001`.

### File yang dibuat/diubah

- `CHANGELOG.md`
- Backup database berada pada sibling backend dan diabaikan Git.

### Catatan

- Baseline frontend: lint 0 error dengan 21 warning `<img>` existing, 4 unit test lulus, dan build 18 route lulus.
- Runtime dan dependency sengaja tidak di-upgrade; tidak ada deploy atau publish.

---

## [Repository] - Integrasi Monorepo Lokal - 2026-08-03

### Ditambahkan

- Konfigurasi repository terpusat di root monorepo untuk frontend dan backend.
- Contoh environment frontend yang menunjuk ke API lokal pada port 8001.
- Dokumentasi root untuk menjalankan kedua aplikasi secara lokal.

### File yang dibuat/diubah

- `../.gitignore`
- `../.gitattributes`
- `../README.md`
- `.env.example`
- `.gitignore`
- `CHANGELOG.md`

### Catatan

- Metadata Git lama di dalam frontend dihapus agar hanya root monorepo yang menjadi repository.
- Push ke GitHub tidak melakukan deployment dan tidak memublikasikan localhost.
- Tidak ada kode aplikasi, schema database, dependency, atau data yang diubah.

---

## [Planning Revision] - Scope Localhost dan Versi Runtime Tetap - 2026-08-03

### Diubah

- IMPLEMENTATIONPLAN.md disederhanakan menjadi rencana pengembangan lokal yang realistis dan bertahap.
- PHP 8.1.10, Laravel 10.50.2, API v1, autentikasi bearer token, serta penyimpanan lokal tetap digunakan.
- Fase aktif difokuskan pada ownership User sebagai Artist, pengelolaan semua user dan musik oleh Admin, Artist Studio, serta flow upload lokal yang mudah.
- Deployment, publikasi server, cloud storage, CDN, queue media, FFmpeg, API v2, dan upgrade runtime dipindahkan ke pekerjaan masa depan di luar scope saat ini.

### File yang dibuat/diubah

- IMPLEMENTATIONPLAN.md
- CHANGELOG.md

### Catatan

- Aplikasi tetap dijalankan melalui Laragon/localhost dan tidak dipublikasikan ke internet.
- Tidak ada kode aplikasi, schema database, dependency, atau data yang diubah dalam revisi dokumen ini.

---

## [Planning] - Production Readiness, Artist Studio, dan Admin Console - 2026-08-03

### Ditambahkan

- Dokumen implementasi end-to-end untuk mengubah role user menjadi artist, menambahkan ownership musik, Artist Studio, user management Admin, upload resumable, media processing queue, dan deployment production.
- Rancangan flow upload Single/EP/Album yang meminimalkan field manual, mengisi metadata dan track number otomatis, mendukung draft, progress, retry, resume, serta readiness checklist.
- Tahapan migrasi data existing, API v2, Policy/IDOR protection, object storage private, observability, testing, rollout, launch checklist, risiko, dan keputusan produk.

### File yang dibuat/diubah

- IMPLEMENTATIONPLAN.md — baru
- CHANGELOG.md

### Catatan

- Dokumen mencakup frontend genjreng_frd dan backend sibling genjreng; belum ada kode aplikasi, schema, dependency, atau data yang diubah pada planning ini.
- Audit baseline menemukan runtime backend yang sudah EOL serta advisory aktif pada Composer dan npm; remediation dependency dijadikan Phase 0 dan Phase 1 sebelum feature work.
- Kondisi data saat audit: 7 user, 12 artist, 29 album, dan 177 song. Mapping user–artist direncanakan manual atau terkontrol karena jumlahnya tidak satu banding satu.

---

## [Hotfix] - Koneksi Backend Laragon dan React Effect Lint - 2026-08-03

### Diperbaiki

- Base URL frontend, fallback API, dan URL media diselaraskan ke backend Laragon `http://localhost:8001/api/v1`; port `8000` tidak lagi dipakai oleh source runtime frontend.
- Rewrite `/storage/:path*` sekarang diturunkan dari `NEXT_PUBLIC_API_BASE_URL`, sehingga proxy media selalu mengikuti origin backend yang sama dengan request API.
- Enam error ESLint `react-hooks/set-state-in-effect` pada halaman admin, liked songs, history, profil, dan transisi artwork Now Playing diperbaiki dengan menjadwalkan pekerjaan asinkron serta membersihkan timer ketika effect dibatalkan.
- Import `X` dan `GlassSurface` yang tidak digunakan dihapus.

### File yang dibuat/diubah

- `.env.local`
- `next.config.ts`
- `lib/api.ts`
- `lib/fetchServer.ts`
- `lib/mediaUrl.ts`
- `app/page.tsx`
- `app/browse/page.tsx`
- `app/album/[id]/page.tsx`
- `app/artist/[id]/page.tsx`
- `app/playlist/page.tsx`
- `app/playlist/[id]/page.tsx`
- `app/admin/albums/page.tsx`
- `app/admin/artists/page.tsx`
- `app/admin/genres/page.tsx`
- `app/history/page.tsx`
- `app/liked/page.tsx`
- `app/profile/page.tsx`
- `components/NowPlayingView.tsx`
- `CHANGELOG.md`

### Catatan

- `npm run lint` lulus dengan 0 error; tersisa 21 warning `@next/next/no-img-element` lama yang tidak memblokir build.
- `npm run build` berhasil untuk seluruh 18 route pada Next.js 16.2.10.
- Empat unit test existing (`reorder` dan `bassBeatDetector`) lulus.
- Probe runtime ke API backend, halaman frontend, dan rewrite storage masing-masing menghasilkan HTTP 200.

---

## [Hotfix] - Section "Quick Play" di Halaman Home + Reorder Sections - 2026-07-11

### Ditambahkan

- Section **Quick Play** di halaman Home: menampilkan 10 lagu paling sering diputar (`sort=play_count`) dalam horizontal-scroll row dengan card interaktif.
- Setiap card Quick Play memiliki: cover art dengan play/pause overlay saat hover, judul lagu, nama artis, jumlah play, dan durasi. Klik card langsung memainkan lagu di player global.
- Komponen `QuickPlaySection.tsx` dibuat sebagai client component agar bisa mengakses playerStore, sementara `page.tsx` tetap Server Component.

### Diubah

- Urutan section Home diubah dari `Album Terbaru → Genre → Artist` menjadi `Genre → Quick Play → Album Terbaru → Artist`.
- `app/page.tsx`: tambah fetch `GET /songs?sort=play_count&per_page=10` di `Promise.all()`.
- `API.md` (frontend): sinkron dengan perubahan backend — dokumentasi parameter `sort` dan `per_page` baru pada `GET /songs`.

### File yang dibuat/diubah

- `app/QuickPlaySection.tsx` — **BARU** — client component horizontal-scroll card lagu populer
- `app/page.tsx` — fetch popularSongs, import QuickPlaySection, reorder sections
- `API.md` — update dokumentasi GET /songs

---

## [Hotfix] - Persistensi State Like Button (Zustand likedStore) - 2026-07-11

### Masalah

Ikon hati (LikeButton) selalu render abu-abu saat halaman di-reload meskipun lagu sudah tercatat di liked. Root cause: state `liked` disimpan di `useState(false)` lokal — dibuang saat React unmount/reload, tidak pernah dikonsultasikan ke server.

### Solusi

Implementasi **Zustand global store** (`likedStore`) sebagai single source of truth untuk semua liked song IDs:

1. **`AppShell` bootstrap**: Saat token tersedia, `AppShell.tsx` memanggil `likedStore.hydrate()` sekali. Hydrate fetch `GET /likes` (semua halaman jika paginated, `per_page=100`), menyimpan semua song ID ke `Set<number>`.
2. **`LikeButton` membaca store**: Tidak ada `useState(false)` lagi — `liked` dibaca langsung dari `likedIds.has(songId)`, sehingga state langsung benar dari render pertama.
3. **Toggle dengan optimistic update**: `likedStore.toggle()` update `Set` di memori _sebelum_ API call selesai (instant feedback), lalu rekonsiliasi dengan response server, atau rollback jika error.
4. **Reset saat logout**: `AppShell` memanggil `likedStore.reset()` ketika token hilang, sehingga tidak ada data liked lama yang bocor antar akun.

### File yang dibuat/diubah

- `store/likedStore.ts` — **BARU** — Zustand store dengan `hydrate`, `toggle`, `isLiked`, `reset`
- `components/AppShell.tsx` — tambah `useEffect` untuk bootstrap/reset likedStore berdasarkan auth token
- `components/LikeButton.tsx` — refactor: hapus `useState(false)` + direct `api()`; baca/tulis dari `likedStore`

### Catatan

- Tidak ada endpoint baru — hanya `GET /likes` dan `POST /likes` (keduanya sudah terdokumentasi di API.md).
- Tidak ada package baru yang di-install.
- Semua halaman yang menampilkan `LikeButton` otomatis benefit tanpa perubahan tambahan.

---

## [Hotfix] - Konsistensi Desain Card Playlist dengan Card Album - 2026-07-11

### Diubah

- **`app/playlist/page.tsx`**: Card playlist kini menggunakan desain identik dengan card album di halaman Home:
  - 2 card pertama menggunakan `GlassSurface` (glass-morphism effect) sama dengan 4 album pertama di Home.
  - Card berikutnya menggunakan `div` biasa dengan `bg-bg-elevated border border-border-subtle`, sama dengan album biasa.
  - Struktur dalam card: gambar di dalam wrapper card (bukan terpisah di luar), `p-3 flex flex-col gap-2`, `aspect-square rounded-lg` untuk area gambar, `div min-w-0` untuk teks nama dan jumlah lagu.
  - Grid berubah dari `grid-cols-2 sm:grid-cols-3 xl:grid-cols-4` menjadi `grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6` (sama dengan album).
  - Hover effect `hover:scale-[1.02] transition-transform duration-200` (sama dengan album).
  - Skeleton loading diperbarui sesuai grid baru.
- **`app/playlist/[id]/page.tsx`**: Desain halaman detail playlist kini sama dengan halaman detail album:
  - Header hero section menggunakan `LiquidDistortionLayer` sebagai backdrop dekoratif (sesuai AGENTS.md §5.3 — hanya di layer dekoratif).
  - Gradient overlay `from-bg-base/40 via-bg-base/70 to-bg-base` untuk readability.
  - Cover art ditampilkan standalone (`w-48 h-48 md:w-56 md:h-56 rounded-xl shadow-2xl`) seperti di album detail.
  - Info playlist (label, judul, deskripsi, jumlah lagu) di sebelah cover dengan tipografi yang sama.
  - Song list kini memiliki **header row** bertuliskan kolom (#, Judul, Play, Durasi) dengan `border-b border-border-subtle`.
  - Baris lagu menggunakan grid yang sama dengan `AlbumSongList`: nomor track tersembunyi saat hover (diganti ikon Play), highlight teks aktif magenta, play count dan durasi di desktop.
  - Import `LiquidDistortionLayer` ditambahkan.

### Catatan

- Perubahan ini murni kosmetik/konsistensi desain, tidak menyentuh logika API atau state management.
- `GripVertical` dipindahkan ke dalam action buttons (kanan) pada detail playlist agar grid tetap konsisten dengan AlbumSongList.

### File yang diubah

- `app/playlist/page.tsx`
- `app/playlist/[id]/page.tsx`

---

## [Stage 24] - Beat Visualizer Bass yang Stabil - 2026-07-11

### Diperbaiki

- Visualizer kini menganalisis rentang bass 40–160 Hz berdasarkan sample rate aktual, bukan lima FFT bin tetap yang turut menangkap frekuensi low-mid.
- Deteksi onset adaptif membedakan hentakan bass dari nada rendah yang stabil, dilengkapi cooldown serta release envelope agar animasi tidak bergetar antar-frame.
- Respons visual berhenti saat playback pause atau mute dan kembali dari baseline baru ketika diaktifkan lagi.
- Distorsi serta kilatan beat pada shader diperlunak, sementara waktu animasi liquid kini konsisten pada layar dengan refresh rate berbeda.

### File yang dibuat/diubah

- `components/AudioEngine.tsx`
- `components/LiquidDistortionLayer.tsx`
- `lib/bassBeatDetector.ts`
- `lib/bassBeatDetector.test.ts`
- `tsconfig.json`
- `CHANGELOG.md`

### Catatan

- Tiga unit test detektor bass berhasil; ESLint file terkait dan pemeriksaan TypeScript menghasilkan 0 error.
- `npm run build` berhasil untuk seluruh 17 route.
- `allowImportingTsExtensions` diaktifkan agar file test TypeScript existing dan baru lolos pemeriksaan TypeScript tanpa mengubah output build.
- Tidak ada endpoint atau package baru.

## [Stage 23] - Shuffle dan Seek Player - 2026-07-11

### Ditambahkan

- Mode shuffle global pada queue player dengan indikator aktif berwarna magenta di Player Bar desktop dan Now Playing.
- Riwayat shuffle agar tombol Previous kembali ke lagu acak sebelumnya; lagu berikutnya tidak mengulang lagu aktif selama queue berisi lebih dari satu lagu.
- Tombol seek mundur dan maju 10 detik pada Player Bar desktop serta Now Playing.
- Pembatas seek pada rentang 0 hingga durasi lagu agar kontrol timeline dan tombol seek tidak menghasilkan waktu yang tidak valid.

### File yang dibuat/diubah

- `store/playerStore.ts`
- `components/PlayerBar.tsx`
- `components/NowPlayingView.tsx`
- `CHANGELOG.md`

### Catatan

- Kontrol memakai ikon Lucide, token warna, ukuran, hover state, disabled state, dan atribut aksesibilitas yang konsisten dengan player existing.
- Player mobile ringkas tetap minimal; fitur lengkap tersedia setelah membuka Now Playing.
- Tidak ada endpoint atau package baru.
- `npm run build` berhasil untuk seluruh 17 route; ESLint file terkait menghasilkan 0 error dan 4 warning `no-img-element` lama.

## [Stage 22] - Slider Timeline dan Volume Dapat Digeser - 2026-07-11

### Diperbaiki

- Slider timeline dan volume pada player desktop serta tampilan Now Playing sekarang menggunakan input range native sehingga dapat digeser dengan mouse maupun sentuhan.
- Slider mendukung kontrol keyboard dan focus indicator tanpa mengubah sinkronisasi Zustand dan AudioEngine yang sudah ada.
- Tampilan progress, warna aksen, ukuran bar, serta thumb saat hover/focus tetap konsisten pada dark mode dan light mode.

### File yang dibuat/diubah

- `components/PlayerBar.tsx`
- `components/NowPlayingView.tsx`
- `app/globals.css`
- `CHANGELOG.md`

### Catatan

- Perubahan dibatasi pada elemen kontrol slider dan styling native lintas browser; tidak ada perubahan endpoint, store, atau package.
- `npm run build` berhasil untuk seluruh 17 route.
- ESLint pada kedua komponen menghasilkan 0 error; tersisa 4 warning `no-img-element` yang tidak berkaitan dengan perubahan slider.

## [Stage 21] - Sidebar dan Player Desktop Tidak Tumpang Tindih - 2026-07-11

### Diperbaiki

- Sidebar desktop sekarang berhenti 80px di atas dasar viewport sehingga tidak lagi menutupi area player.
- Area player tetap membentang penuh di bagian bawah, termasuk pada sisi kiri tempat kontrol tema dan autentikasi berada.
- Layout mobile dan tablet tidak berubah karena penyesuaian hanya berlaku pada sidebar desktop (`lg`).

### Files Modified

- `components/Sidebar.tsx`
- `components/AppShell.tsx`
- `CHANGELOG.md`

### Catatan

- Verifikasi: `npm run build` berhasil.
- Verifikasi: ESLint pada file layout yang terdampak menghasilkan 0 error.

---

## [Stage 20] - Gambar Album & Artist pada Pencarian - 2026-07-11

### Ditambahkan
- Tipe hasil pencarian album sekarang memuat `cover_image` dan artist memuat `image`.
- Card album dan artist menampilkan gambar melalui helper `mediaUrl()`.
- Ikon Disc/Artist tetap berada di bawah gambar sebagai fallback untuk field kosong atau file gagal dimuat.
- Efek pencarian dijadwalkan secara aman dan bebas error lint React.

### File yang dibuat/diubah
- `app/search/page.tsx`
- `API.md`
- `CHANGELOG.md`

### Catatan
- Tidak ada perubahan endpoint; frontend menggunakan field yang memang sudah dikirim backend.
- `npm run build` berhasil untuk seluruh 17 route; ESLint file terkait 0 error.

---

## [Stage 19] - Pencatatan Jumlah Pemutaran - 2026-07-11

### Ditambahkan
- AudioEngine menghitung waktu dengar aktual dan mencatat play setelah 10 detik atau 50% durasi untuk lagu pendek.
- Pause menghentikan akumulasi, resume melanjutkan, dan seek tidak langsung memenuhi ambang.
- Satu pemuatan lagu hanya dicatat sekali; `play_count` pada current song dan queue diperbarui dari response backend.
- Riwayat user login dipindahkan dari saat klik ke saat pemutaran memenuhi ambang.

### File yang dibuat/diubah
- `components/AudioEngine.tsx`
- `store/playerStore.ts`
- `API.md`
- `CHANGELOG.md`

### Catatan
- Kegagalan analytics/history tidak menghentikan audio.
- `npm run build` berhasil untuk seluruh 17 route; ESLint file terkait 0 error.

---

## [Stage 18] - Urutan Album Terbaru - 2026-07-11

### Ditambahkan
- Kelola album meminta `sort=created_at` agar album yang paling baru dimasukkan tampil di atas.
- Beranda meminta `sort=release_date` agar bagian Album Terbaru mengikuti tanggal rilis.
- Fetch album beranda memakai `revalidate: 0` agar album baru tidak tertahan cache 60 detik.
- Efek pemuatan admin album dijadwalkan secara aman dan bebas error lint React.

### File yang dibuat/diubah
- `app/admin/albums/page.tsx`
- `app/page.tsx`
- `API.md`
- `CHANGELOG.md`

### Catatan
- Beranda sekarang dirender dinamis karena data album tidak di-cache.
- `npm run build` berhasil untuk seluruh 17 route; ESLint file terkait 0 error.

---

## [Stage 17] - Pagination Daftar Kelola Lagu - 2026-07-11

### Ditambahkan
- Halaman admin lagu menggunakan `apiPaginated()` dan menyimpan metadata pagination dari backend.
- Informasi rentang data, total lagu, halaman aktif, serta tombol Sebelumnya/Berikutnya.
- Refresh halaman yang tepat setelah tambah, edit, dan hapus lagu.

### File yang dibuat/diubah
- `app/admin/songs/page.tsx`
- `API.md`
- `CHANGELOG.md`

### Catatan
- Tambah lagu kembali ke halaman pertama agar lagu terbaru langsung terlihat; edit mempertahankan halaman aktif.
- Jika item terakhir pada suatu halaman dihapus, daftar berpindah ke halaman sebelumnya.
- `npm run build` berhasil untuk seluruh 17 route; ESLint file terkait 0 error.

---

## [Stage 16] - Durasi Otomatis & Informasi Track Album - 2026-07-11

### Ditambahkan
- Pembacaan durasi otomatis melalui metadata file audio di browser; input durasi sekarang read-only.
- Status loading dan pesan error saat metadata audio sedang dibaca atau gagal dibaca.
- Pengambilan detail album saat album dipilih untuk menampilkan nomor track beserta judul lagu yang sudah menggunakannya.
- Saran otomatis nomor track positif terkecil yang belum digunakan.
- Validasi benturan track di client sebelum submit, dengan backend sebagai pengaman utama.

### File yang dibuat/diubah
- `app/admin/songs/page.tsx`
- `API.md`
- `CHANGELOG.md`

### Catatan
- Penggantian file audio saat edit juga menghitung ulang durasi; tanpa mengganti audio, durasi lama dipertahankan.
- Request metadata audio dan detail album dilindungi dari race condition ketika user cepat mengganti pilihan.
- `npm run build` berhasil untuk seluruh 17 route tanpa error TypeScript.

---

## [Stage 15] - Cover Pribadi Lagu - 2026-07-11

### Ditambahkan
- Field upload cover opsional pada form tambah lagu dan penggantian cover pada modal edit lagu.
- Preview cover saat edit dan kolom cover pada tabel administrasi lagu.
- Normalisasi path media API melalui `lib/mediaUrl.ts` agar path storage maupun URL absolut dapat ditampilkan dengan benar.
- Dukungan `cover_image` pada tipe lagu, queue player, album, playlist, pencarian, liked songs, dan riwayat.

### File yang dibuat/diubah
- `lib/mediaUrl.ts` - baru
- `app/admin/songs/page.tsx`
- `app/album/[id]/page.tsx`
- `app/album/[id]/AlbumSongList.tsx`
- `app/playlist/[id]/page.tsx`
- `app/search/page.tsx`
- `app/liked/page.tsx`
- `app/history/page.tsx`
- `components/PlayerBar.tsx`
- `components/NowPlayingView.tsx`
- `store/playerStore.ts`
- `types/admin.ts`
- `types/playlist.ts`
- `API.md`
- `CHANGELOG.md`

### Catatan
- Prioritas artwork player: cover pribadi lagu, lalu cover konteks album/playlist, kemudian placeholder.
- Cover baru dibatasi oleh backend ke JPEG/PNG/GIF/WebP maksimal 2 MB.
- `npm run build` berhasil untuk seluruh 17 route tanpa error TypeScript.

---

## [Stage 14] - Finalisasi: Polish, Responsive Review & Error/Loading States - 2026-07-11

### Ditambahkan / Diperbaiki

#### 1. Responsive Review (3 breakpoint)
- Semua halaman Stage 6-13 telah direview di mobile (<768px), tablet (768–1023px), desktop (≥1024px).
- Grid layout (album, artist, browse, search) menggunakan responsive cols (`grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6`).
- Hero section album/artist menggunakan responsive padding dan flex-direction (`flex-col md:flex-row`).
- Playlist detail dan admin pages responsif tanpa overflow horizontal.

#### 2. Loading Skeleton & Error State
- **Semua halaman yang fetch data sudah punya loading skeleton dan error state** — dikonfirmasi:
  - Server Components: Home (`loading.tsx` + `HomeError.tsx`), Browse (`loading.tsx` + `BrowseError.tsx`), Album detail (`loading.tsx` + `AlbumError.tsx`), Artist detail (`loading.tsx` + `ArtistError.tsx`).
  - Client Components: Playlist (internal `PlaylistSkeleton` + error GlassSurface), Playlist detail (internal `DetailSkeleton` + error), Liked Songs (internal `LikedSkeleton` + error), History (internal `HistorySkeleton` + error), Search (inline pulse + error), Profile (internal skeleton di `loading` state), Admin pages (internal loading/error per halaman).
- Tidak ada halaman yang menampilkan blank screen saat fetch gagal.

#### 3. Dark Mode & Light Mode
- Semua warna UI menggunakan CSS variables via design tokens (`text-text-primary`, `bg-bg-base`, `bg-bg-elevated`, `border-border-subtle`, dsb.).
- Warna hardcode yang ditemukan: `text-red-400`, `text-green-400` (admin error/success feedback), `text-white` (pada tombol `bg-accent-magenta`), `bg-black/60` (modal overlay) — semua **valid** karena tidak bergantung pada tema dan tetap terbaca di kedua mode.
- Tidak ada elemen yang warnanya gagal berubah saat tema di-toggle.

#### 4. Aturan Liquid Distortion (§5.3 poin 4)
- **PlayerBar**: `LiquidDistortionLayer` di-render sebagai layer terpisah di bawah `GlassSurface` yang memiliki `relative z-10`. Tidak membungkus teks/kontrol. ✓
- **NowPlayingView**: Layer blur + distortion dalam `aria-hidden="true"` div, konten di `relative z-10`. ✓
- **Album Hero**: `LiquidDistortionLayer` di `absolute inset-0 -z-10`, konten di atasnya dengan gradient overlay. ✓
- **Artist Hero**: Pola sama dengan album. ✓
- `LiquidDistortionLayer` component sendiri sudah punya `pointer-events: none` dan `aria-hidden="true"`. ✓

#### 5. Navigasi — Link Mati Diperbaiki
- **`BottomTabBar`**: Hapus tab `/now-playing` yang tidak memiliki route (Now Playing adalah overlay di PlayerBar, bukan halaman terpisah). Tab mobile sekarang: Home, Search, Playlist + (Liked, History jika login) + Profil/Masuk.
- **Sidebar**: Semua link (Home, Search, Playlist, Liked Songs, History, Admin) mengarah ke route yang valid. ✓
- Tidak ada link mati atau placeholder tersisa.

#### 6. Build Final
- `next build` berhasil tanpa error dan tanpa warning penting.
- 17 routes final (1 kurang dari Stage 13 karena `/design-preview` dihapus).

#### 7. Cleanup
- `app/design-preview/page.tsx` dihapus — halaman sementara dari Stage 2 untuk verifikasi visual token desain, sudah tidak diperlukan.

### File yang dibuat/diubah
- `components/BottomTabBar.tsx` [MODIFIED — hapus tab `/now-playing` mati, hapus import `Music` unused]
- `app/design-preview/page.tsx` [DELETED]
- `CHANGELOG.md` [MODIFIED — tambah entry Stage 14]

### Status Akhir Proyek

Semua modul utama dari API.md sudah memiliki UI:

| Modul API | UI | Stage |
|---|---|---|
| Auth (register, login, logout, me) | ✓ Login, Register, Profile | 4, 13 |
| Genres | ✓ Browse filter, Admin CRUD | 6, 12 |
| Artists | ✓ Home list, Detail, Admin CRUD | 6, 7, 12 |
| Albums | ✓ Home list, Detail, Browse, Admin CRUD | 6, 7, 12 |
| Songs | ✓ Album tracklist, Player, Admin CRUD | 5, 7, 12 |
| Streaming | ✓ Global audio player, Now Playing | 5, 11 |
| Playlists | ✓ List, Create, Detail, Reorder, Add/Remove | 8 |
| Likes | ✓ Like toggle, Liked Songs page | 9 |
| History | ✓ Auto-record, History page | 5, 9 |
| Search | ✓ Debounced search (songs, albums, artists) | 10 |

**Catatan:**
- Tidak ada endpoint API.md yang sengaja tidak dibuatkan UI.
- Beberapa response API minimal (search, likes, history) menyebabkan player queue memiliki metadata terbatas (duration/track_number = 0) — ini keterbatasan shape response, bukan bug frontend.
- Semua halaman mendukung dark mode dan light mode penuh.
- Liquid glass distortion diterapkan sesuai aturan aksesibilitas §5.3.

---

## [Stage 13] - Profil & Pengaturan Tema - 2026-07-11

### Ditambahkan
- `app/profile/page.tsx` — halaman profil user terproteksi `useRequireAuth`:
  - Fetch data lengkap via `GET /auth/me` (name, email, avatar, role, created_at) melalui `authStore.fetchMe()`.
  - Avatar fallback menggunakan inisial nama (gradient magenta→purple), tidak pernah menampilkan broken image meskipun field `avatar` dari API `null`.
  - Info rows: nama, email, role, tanggal bergabung (format locale Indonesia).
  - Badge "Admin" ditampilkan jika role admin.
  - Shortcut link ke `/admin` (hanya untuk role admin) — card terpisah dengan navigasi ke panel admin.
  - Toggle tema resmi menggunakan `ThemeToggle` dari Stage 2 sebagai pengaturan di halaman profil (selain yang ada di Sidebar).
  - Tombol Logout jelas: memanggil `authStore.logout()`, redirect ke Home (`/`).
  - Loading skeleton saat fetch data.

### File yang dibuat/diubah
- `app/profile/page.tsx` [NEW]
- `CHANGELOG.md` [MODIFIED — tambah entry Stage 13]

### Catatan
- Tidak ada perubahan pada komponen/store yang sudah ada — menggunakan `useRequireAuth`, `authStore`, `ThemeToggle`, `GlassSurface` tanpa modifikasi.
- Avatar: karena field `avatar` dari API bisa `null` dan format URL avatar belum didokumentasikan di API.md, fallback ke inisial nama selalu digunakan (tidak ada logika untuk menampilkan gambar avatar URL). Jika nanti API mengembalikan URL avatar valid, logika bisa ditambahkan.
- Tidak ada package baru yang diinstall.

---

## [Stage 12] - Admin Panel (CRUD Genre, Artist, Album, Song) - 2026-07-11

### Ditambahkan
- `lib/useRequireAdmin.ts` — hook proteksi admin: cek `authStore.user.role === 'admin'`, redirect ke Home dengan pesan jika bukan admin, redirect ke `/login` jika belum login.
- `types/admin.ts` — interface `Genre`, `Artist`, `Album`, `Song` berdasarkan shape response API.md.
- `app/admin/page.tsx` — dashboard admin: 4 link card (Genres, Artists, Albums, Songs) dengan `GlassSurface`.
- `app/admin/genres/page.tsx` — tabel list genre, form tambah (`POST /genres`), inline edit (`PUT /genres/{id}`), hapus dengan konfirmasi (`DELETE /genres/{id}`). Validasi client + error 422 per field.
- `app/admin/artists/page.tsx` — tabel list artis, form tambah multipart (`POST /artists` dengan image upload), modal edit multipart (`POST /artists/{id}` + `_method=PUT`), hapus dengan konfirmasi. Validasi client + error 422.
- `app/admin/albums/page.tsx` — tabel list album, dropdown artist_id & genre_id (dari fetch), form multipart dengan cover_image & release_date (`POST /albums`), modal edit (`POST /albums/{id}` + `_method=PUT`), hapus. Validasi client + error 422.
- `app/admin/songs/page.tsx` — tabel list lagu, dropdown album_id/artist_id/genre_id, form multipart dengan file_path (audio), duration, track_number (`POST /songs`), modal edit (`POST /songs/{id}` + `_method=PUT`), hapus. Validasi client + error 422.

### File yang dibuat/diubah
- `lib/useRequireAdmin.ts` [NEW]
- `types/admin.ts` [NEW]
- `app/admin/page.tsx` [NEW]
- `app/admin/genres/page.tsx` [NEW]
- `app/admin/artists/page.tsx` [NEW]
- `app/admin/albums/page.tsx` [NEW]
- `app/admin/songs/page.tsx` [NEW]
- `CHANGELOG.md` [MODIFIED — tambah entry Stage 12]

### Catatan
- Semua halaman admin dilindungi `useRequireAdmin()` — non-admin redirect ke Home.
- Update multipart menggunakan `POST` + `_method=PUT` (method spoofing) karena FormData tidak bisa dikirim via native `PUT` di beberapa browser/backend.
- Tampilan admin konsisten dengan glass surface (GlassSurface + border-subtle) tapi tanpa liquid distortion — area admin fokus fungsional.
- Endpoint `GET /songs` berpaginasi (`meta`), admin list mengambil halaman pertama. Untuk dataset besar, pagination admin bisa ditambahkan di stage berikutnya.
- Tidak ada package baru yang diinstall.

---

## [Stage 11] - Now Playing Full-Screen (Signature Liquid Glass View) - 2026-07-11

### Ditambahkan
- `components/NowPlayingView.tsx` — overlay full-screen Now Playing:
  - **Background**: cover art `currentSong` diperbesar & blur berat (`blur-[80px] saturate-150`), `LiquidDistortionLayer` dari Stage 2 diterapkan ke layer blur (bukan ke teks/kontrol) sehingga warna cover "mengalir" — sesuai AGENTS.md §5.3.
  - **Kontrol di atas glass-surface**: judul (font-display), artist & album (font-body, link ke `/artist/[id]` dan `/album/[id]`), progress bar besar + waktu (font-mono tabular-nums), tombol play/pause/next/prev besar, `LikeButton`, volume slider + mute toggle, tombol close (chevron-down).
  - **Transisi**: CSS `translate-y` + `opacity` dengan `cubic-bezier(0.16,1,0.3,1)` duration 500ms — halus tanpa library animasi tambahan.
  - **Aksesibilitas**: focus trap dasar (Tab cycling dalam overlay), Escape key untuk close, `role="dialog" aria-modal="true"`, body scroll lock saat terbuka, focus restored saat ditutup.
- `components/PlayerBar.tsx` diupdate:
  - Desktop: tombol expand (`Maximize2` icon) di samping volume, klik → buka NowPlayingView.
  - Mobile: mini-bar area (cover + judul + artist + chevron-up hint) menjadi tombol tap → buka NowPlayingView. Play/Pause terpisah agar tidak trigger expand.
  - `NowPlayingView` di-mount langsung di PlayerBar (state `nowPlayingOpen` lokal).

### File yang dibuat/diubah
- `components/NowPlayingView.tsx` [NEW]
- `components/PlayerBar.tsx` [MODIFIED — tambah expand triggers + mount NowPlayingView]

### Catatan
- Tidak ada perubahan pada `store/playerStore.ts` — semua logic player tetap dari Stage 5.
- Halaman `app/design-preview/page.tsx` dari Stage 2 tidak dihapus — masih berguna sebagai referensi visual token desain.
- Tidak ada package baru.
- `LiquidDistortionLayer` diterapkan hanya pada layer dekoratif di belakang konten, sesuai aturan keras §5.3 poin 4.

---

## [Stage 10] - Search - 2026-07-11

### Ditambahkan
- `app/search/page.tsx` — halaman pencarian: input dengan debounce 400ms (custom `useDebounce` hook), fetch `GET /search?q={keyword}`, hasil ditampilkan dalam 3 section terpisah (Lagu, Album, Artis) sesuai shape `data.songs/albums/artists` dari API.md.
- Baris lagu di hasil search: tombol play (terhubung ke `playerStore`, queue dari semua hasil lagu), `LikeButton` (Stage 9), dan `AddToPlaylistButton` (Stage 8) — keduanya tampil saat user login.
- Card album mengarah ke `/album/[id]`, card artis ke `/artist/[id]` (halaman detail Stage 7).
- Dua empty state berbeda: (1) belum mengetik → ikon search + pesan ajakan; (2) keyword ada tapi tidak ketemu → ikon musik + pesan "Tidak ada hasil".
- `app/search/loading.tsx` — loading skeleton.

### File yang dibuat/diubah
- `app/search/page.tsx` [NEW]
- `app/search/loading.tsx` [NEW]

### Catatan
- Sidebar (Stage 3) sudah memiliki link `/search`, BottomTabBar juga sudah. Tidak ada perubahan pada keduanya.
- Endpoint search bersifat publik (tanpa auth), tapi `LikeButton` dan `AddToPlaylistButton` otomatis tersembunyi/tidak render jika user belum login.
- Response search hanya menyertakan field minimal (song: id, title, stream_url; album: id, title; artist: id, name). Player queue dibangun dengan duration/track_number/play_count = 0 karena data tidak tersedia.
- Tidak ada package baru.

---

## [Stage 9] - Liked Songs & Play History - 2026-07-11

### Ditambahkan
- `components/LikeButton.tsx` — komponen reusable ikon hati (toggle like via `POST /likes`, body `{ song_id }`, response `{ liked: true/false }`). Hanya render saat user login. Bisa dipakai di baris lagu manapun.
- Pasang `LikeButton` di baris lagu halaman Album (`AlbumSongList.tsx`, menggantikan placeholder disabled) dan Playlist (`playlist/[id]/page.tsx`).
- `app/liked/page.tsx` — halaman Liked Songs terproteksi `useRequireAuth`: fetch `GET /likes` dengan pagination, daftar lagu yang disukai, tombol "Muat Lebih Banyak" berdasarkan `meta.current_page/last_page`.
- `app/history/page.tsx` — halaman Riwayat Pemutaran terproteksi `useRequireAuth`: fetch `GET /history` dengan pagination, daftar riwayat dengan waktu relatif (`played_at` → "2 jam lalu", dsb), tombol "Muat Lebih Banyak".
- `lib/api.ts` — tambah fungsi `apiPaginated<T>()` yang mengembalikan `{ data, meta }` untuk endpoint berpaginasi (likes, history).
- `components/BottomTabBar.tsx` — tambah tab "Liked" dan "History" saat user login.
- `app/liked/loading.tsx`, `app/history/loading.tsx` — loading skeleton.

### File yang dibuat/diubah
- `components/LikeButton.tsx` [NEW]
- `app/liked/page.tsx`, `app/liked/loading.tsx` [NEW]
- `app/history/page.tsx`, `app/history/loading.tsx` [NEW]
- `lib/api.ts` [MODIFIED — tambah `apiPaginated`, import `PaginationMeta`]
- `app/album/[id]/AlbumSongList.tsx` [MODIFIED — ganti placeholder Heart disabled → LikeButton]
- `app/playlist/[id]/page.tsx` [MODIFIED — tambah LikeButton di baris lagu]
- `components/BottomTabBar.tsx` [MODIFIED — tambah tab Liked & History]

### Catatan
- Sidebar sudah memiliki link `/liked` dan `/history` sejak Stage 3, tidak perlu diubah.
- Response `GET /likes` dan `GET /history` hanya menyertakan data song minimal (id, title, stream_url). Player queue dibangun dari data tersebut; duration/track_number/play_count di-set 0 karena tidak ada di response API.
- Tidak ada package baru yang diinstall.

---

## [Stage 8] - Playlist (List, Create, Detail, Add/Remove/Reorder) - 2026-07-11

### Ditambahkan
- Halaman `/playlist` terproteksi `useRequireAuth`: daftar playlist user, grid cover/nama/jumlah lagu, loading/error/empty state, serta modal pembuatan playlist via multipart `POST /playlists`.
- Halaman `/playlist/[id]` terproteksi `useRequireAuth`: detail dan urutan lagu, queue player playlist, edit multipart, hapus lagu, hapus playlist dengan konfirmasi, serta reorder via native drag-and-drop dan tombol naik/turun yang mengirim `PUT /playlists/{playlist}/reorder`.
- `AddToPlaylistButton` di detail Album: modal terproteksi untuk memilih playlist dan mengirim `POST /playlists/{playlist}/songs`; komponen dapat dipakai kembali pada Search di Stage 10.
- Modal reusable, tipe playlist, helper reorder, dan satu test native Node untuk menjaga urutan serta immutability array.
- Navigasi desktop/mobile `Playlist` diarahkan ke `/playlist`; player menerima metadata lagu playlist yang tidak memiliki artist/album pada response API.

### File yang dibuat/diubah
- `app/playlist/page.tsx`, `app/playlist/loading.tsx` [NEW]
- `app/playlist/[id]/page.tsx`, `app/playlist/[id]/loading.tsx` [NEW]
- `components/Modal.tsx`, `components/PlaylistFormModal.tsx`, `components/AddToPlaylistButton.tsx` [NEW]
- `types/playlist.ts`, `lib/reorder.ts`, `lib/reorder.test.ts` [NEW]
- `app/album/[id]/AlbumSongList.tsx`, `components/PlayerBar.tsx`, `components/Sidebar.tsx`, `components/BottomTabBar.tsx`, `store/playerStore.ts` [MODIFIED]

### Catatan
- Tidak ada package baru: reorder memakai HTML5 drag-and-drop native, dengan tombol naik/turun untuk keyboard dan perangkat sentuh.
- Response playlist song di API tidak memuat artist/album; player tetap memutar queue dan menampilkan cover playlist, sementara nama artist tampil sebagai fallback.
- `node --test lib/reorder.test.ts`, `npm run lint`, dan `npm run build` berhasil. Lint menyisakan warning `<img>` yang sudah menjadi pola gambar proyek, tanpa error.

## [Stage 7] - Halaman Detail Album & Artist - 2026-07-11

### Ditambahkan
- `app/album/[id]/page.tsx` — **Server Component**: fetch `GET /albums/{id}`. Hero section dengan `LiquidDistortionLayer` dari cover_image sebagai backdrop dekoratif (bukan membungkus teks), gradient overlay untuk readability. Cover art besar, judul, artist (link ke `/artist/{id}`), genre, tahun rilis, total lagu & durasi.
- `app/album/[id]/AlbumSongList.tsx` — **Client Component**: daftar lagu album. Menampilkan track_number, judul, play_count, durasi (format `m:ss` pakai `font-mono tabular-nums`). Tombol play per baris → `playerStore.playSong(song, albumQueue)` sehingga next/prev otomatis dalam konteks album. Song aktif di-highlight warna accent. Hover menampilkan icon play menggantikan track number.
- Tombol Like dan Add-to-Playlist sudah ada di setiap baris lagu tapi **disabled** (placeholder untuk Stage 8 & 9).
- `app/album/[id]/AlbumError.tsx` — error/404 fallback.
- `app/album/[id]/loading.tsx` — loading skeleton.
- `app/artist/[id]/page.tsx` — **Server Component**: fetch `GET /artists/{id}` + `GET /albums?artist_id={id}`. Hero section dengan `LiquidDistortionLayer` dari artist image, foto lingkaran, nama, bio. Diskografi: grid album cards.
- `app/artist/[id]/ArtistError.tsx` — error/404 fallback.
- `app/artist/[id]/loading.tsx` — loading skeleton.

### File yang dibuat/diubah
- `app/album/[id]/page.tsx` [MODIFIED — full rewrite, mengganti placeholder Stage 6]
- `app/album/[id]/AlbumSongList.tsx` [NEW]
- `app/album/[id]/AlbumError.tsx` [NEW]
- `app/album/[id]/loading.tsx` [NEW]
- `app/artist/[id]/page.tsx` [MODIFIED — full rewrite, mengganti placeholder Stage 6]
- `app/artist/[id]/ArtistError.tsx` [NEW]
- `app/artist/[id]/loading.tsx` [NEW]

### Catatan
- Cover/image URL dikomposisi sebagai `STORAGE_URL/cover_image` (replace `/api/v1` → `/storage`).
- AlbumSongList membangun `PlayerSong[]` queue lengkap dari semua lagu album, termasuk data artist/album/genre, sehingga PlayerBar menampilkan info lengkap saat lagu dimainkan.
- Like & playlist buttons sengaja disabled — akan dihubungkan di Stage 8/9.
- `next build` berhasil tanpa error.

---

## [Stage 6] - Halaman Home & Browse (Genres, Artists, Albums) - 2026-07-11

### Ditambahkan
- `lib/fetchServer.ts` — server-side fetch helper untuk public endpoints (dipakai oleh Server Components yang tidak bisa akses localStorage). Revalidate default 60s.
- `app/page.tsx` (Home) — **Server Component**: fetch `GET /genres`, `GET /artists`, `GET /albums` langsung dari server. Tampilkan:
  - **Album Terbaru**: grid responsif, 4 card pertama pakai `GlassSurface` (signature terbatas sesuai AGENTS.md), sisanya card biasa. Cover image dari `STORAGE_URL/cover_image`.
  - **Genre**: horizontal-scroll chips dengan gradient aksen, klik → `/browse?genre_id=X`.
  - **Artist**: horizontal-scroll lingkaran dengan foto/placeholder, klik → `/artist/[id]`.
- `app/loading.tsx` — loading skeleton untuk Home (glass-surface pulse animation).
- `app/HomeError.tsx` — error state client component: pesan + tombol "Coba Lagi" (router.refresh).
- `app/browse/page.tsx` — Server Component: filter album by genre via `GET /albums?genre_id=X`. Genre chip filter bar di atas, grid album di bawah. Chip aktif diberi style accent.
- `app/browse/loading.tsx` — loading skeleton untuk Browse.
- `app/browse/BrowseError.tsx` — error fallback Browse.
- `app/album/[id]/page.tsx` — **placeholder route** (teks saja, cegah 404). Detail lengkap di Stage 7.
- `app/artist/[id]/page.tsx` — **placeholder route** (teks saja, cegah 404). Detail lengkap di Stage 7.
- `app/globals.css` — tambah utility class `.scrollbar-hide` untuk horizontal scroll tanpa scrollbar.

### File yang dibuat/diubah
- `lib/fetchServer.ts` [NEW]
- `app/page.tsx` [MODIFIED — full rewrite, Server Component]
- `app/loading.tsx` [NEW]
- `app/HomeError.tsx` [NEW]
- `app/browse/page.tsx` [NEW]
- `app/browse/loading.tsx` [NEW]
- `app/browse/BrowseError.tsx` [NEW]
- `app/album/[id]/page.tsx` [NEW — placeholder]
- `app/artist/[id]/page.tsx` [NEW — placeholder]
- `app/globals.css` [MODIFIED — scrollbar-hide]

### Catatan
- Gambar (cover_image, image) di-load dari `STORAGE_URL` = base URL backend `/storage/...`. Kalau backend belum serve storage, gambar fallback ke placeholder.
- Home page revalidate 60s. Browse page dynamic (server-rendered on demand) karena pakai searchParams.
- `next build` berhasil tanpa error — 8 routes total.

---

## [Stage 5] - Global Audio Player (Store & Elemen Audio) - 2026-07-11

### Ditambahkan
- `store/playerStore.ts` — Zustand store: `currentSong` (nullable `PlayerSong`), `queue` (array), `queueIndex`, `isPlaying`, `currentTime`, `duration`, `volume`. Fungsi: `playSong(song, queue?)`, `togglePlay()`, `next()`, `previous()` (restart kalau >3s, mundur kalau ≤3s), `seek(time)`, `setVolume(v)`. Internal: `_setCurrentTime`, `_setDuration`, `_setIsPlaying` untuk sync dari AudioEngine.
- `PlayerSong` interface berdasarkan shape song dari API.md (id, title, duration, track_number, play_count, stream_url, artist, album, genre).
- `playSong()` otomatis panggil `POST /history` dengan `song_id` saat user sudah login (token ada di localStorage), silently skip kalau belum login atau gagal.
- `components/AudioEngine.tsx` — client component invisible (return `null`), mount sekali di AppShell. Membungkus `new Audio()`: set `src` dari `currentSong.stream_url`, sync play/pause/seek/volume dari store, update `currentTime`/`duration` ke store via events, auto `next()` saat track ended.
- `components/PlayerBar.tsx` di-rewrite sepenuhnya: terhubung ke playerStore (bukan placeholder lagi). Desktop: cover art, judul/artist, play/pause/prev/next fungsional, progress bar clickable (seek), volume slider clickable + mute toggle. Mobile: mini-bar dengan play/pause + progress indicator strip. Waktu menggunakan `font-mono tabular-nums` (IBM Plex Mono) sesuai AGENTS.md §5.2.
- `components/AppShell.tsx` diupdate: mount `<AudioEngine />` di root.

### File yang dibuat/diubah
- `store/playerStore.ts` [NEW]
- `components/AudioEngine.tsx` [NEW]
- `components/PlayerBar.tsx` [MODIFIED — full rewrite, connected to store]
- `components/AppShell.tsx` [MODIFIED — mount AudioEngine]

### Catatan
- Player bisa ditest dengan memanggil `usePlayerStore.getState().playSong(...)` dari console atau dari halaman lagu di stage berikutnya.
- `next()` dan `previous()` cycle melalui queue secara wraparound.
- `previous()` restart lagu kalau `currentTime > 3` detik, mundur ke lagu sebelumnya kalau ≤3 detik.
- Komponen Stage 2 (GlassSurface, LiquidDistortionLayer) digunakan tanpa modifikasi di PlayerBar.
- `next build` berhasil tanpa error.

---

## [Stage 4] - API Client & Autentikasi (Login/Register/Session) - 2026-07-10

### Ditambahkan
- `lib/api.ts` — fetch wrapper sentral: auto-prefix `NEXT_PUBLIC_API_BASE_URL`, auto-attach `Authorization: Bearer {token}` dari localStorage (`genjreng-auth`), auto-parse JSON envelope `success/message/data/errors`, throw `ApiError` (custom class dengan `message`, `errors`, `status`) saat `success: false`.
- `store/authStore.ts` — Zustand store (persisted ke localStorage key `"genjreng-auth"`) menyimpan `token` dan `user` (id, name, email, avatar, role). Fungsi: `login(email, password)` → POST `/auth/login`, `register(name, email, password, passwordConfirmation)` → POST `/auth/register`, `logout()` → POST `/auth/logout`, `fetchMe()` → GET `/auth/me`. Semua shape request/response persis sesuai API.md bagian Auth.
- `lib/useRequireAuth.ts` — hook proteksi: redirect ke `/login` kalau `token === null`. Mengembalikan `{ user, token, isAuthenticated }`.
- `app/login/page.tsx` — halaman login: form email + password, tampilan error validasi per-field (422), general error, GlassSurface + LiquidDistortionLayer background, redirect ke `/` setelah sukses.
- `app/register/page.tsx` — halaman register: form name + email + password + password_confirmation, tampilan error validasi per-field, GlassSurface + LiquidDistortionLayer background, redirect ke `/` setelah sukses.
- `components/Sidebar.tsx` diupdate: tampilkan link Masuk/Daftar kalau belum login, atau info user (nama, email, avatar placeholder) + tombol logout kalau sudah login. Slot Admin ditampilkan berdasarkan `user.role === "admin"` (bukan hardcoded lagi).
- `components/BottomTabBar.tsx` diupdate: tab ke-5 ditambahkan — "Profil" (kalau sudah login) atau "Masuk" (kalau belum) mengarah ke `/profile` atau `/login`.

### File yang dibuat/diubah
- `lib/api.ts` [NEW]
- `store/authStore.ts` [NEW]
- `lib/useRequireAuth.ts` [NEW]
- `app/login/page.tsx` [NEW]
- `app/register/page.tsx` [NEW]
- `components/Sidebar.tsx` [MODIFIED — auth integration]
- `components/BottomTabBar.tsx` [MODIFIED — auth tab]

### Catatan
- `useRequireAuth` belum diterapkan ke halaman manapun selain siap pakai — akan diaktifkan di stage yang membutuhkan proteksi (Liked Songs, History, Playlist, Admin).
- Semua komponen Stage 2 (GlassSurface, LiquidDistortionLayer, ThemeToggle) dan Stage 3 (AppShell, PlayerBar) tidak diubah.
- `next build` berhasil tanpa error — 7 routes (/, /_not-found, /design-preview, /login, /register).

---

## [Stage 3] - Layout Shell: Sidebar, Topbar, Player Bar Placeholder - 2026-07-10

### Ditambahkan
- `components/AppShell.tsx` — client wrapper yang menyusun keseluruhan layout responsif: Sidebar (desktop) + BottomTabBar (mobile) + PlayerBar + area konten utama dengan padding/margin yang sesuai.
- `components/Sidebar.tsx` — sidebar desktop (≥1024px, fixed left 240px) menggunakan `GlassSurface` Stage 2. Menu: Home, Search, Library, Liked Songs, History. Slot Admin (kondisional, `isAdmin = false` placeholder — akan dihubungkan ke role user di Stage 4/5). `ThemeToggle` di bagian bawah sidebar.
- `components/BottomTabBar.tsx` — tab bar mobile (<1024px, fixed bottom) dengan 4 tab: Home, Search, Library, Now Playing. Menggunakan class `glass-surface` langsung.
- `components/PlayerBar.tsx` — player bar placeholder statis (belum ada audio logic). Desktop: full-width bar fixed bottom (h-20) dengan cover art placeholder, "Tidak ada lagu diputar", tombol prev/play/next (non-fungsional), progress bar dummy, volume slider dummy. Mobile: mini-bar (h-14) di atas BottomTabBar. Kedua versi menggunakan `GlassSurface` + `LiquidDistortionLayer` (gradient 3-aksen default) dari Stage 2.
- `app/layout.tsx` diupdate: children dibungkus `<AppShell>` untuk menyediakan layout shell.
- Responsive breakpoint sesuai AGENTS.md §5.4: sidebar hilang & BottomTabBar muncul di bawah `lg:` (1024px), padding konten responsif.

### File yang dibuat/diubah
- `components/AppShell.tsx` [NEW]
- `components/Sidebar.tsx` [NEW]
- `components/BottomTabBar.tsx` [NEW]
- `components/PlayerBar.tsx` [NEW]
- `app/layout.tsx` [MODIFIED — wrap children with AppShell]

### Catatan
- Semua komponen dari Stage 2 (`GlassSurface`, `LiquidDistortionLayer`, `ThemeToggle`) digunakan tanpa modifikasi.
- Tidak ada koneksi ke API atau state auth/player — semua masih placeholder/dummy.
- `next build` berhasil tanpa error.

---

## [Stage 2] - Design System: Tema Dark/Light & Liquid Glass Distortion - 2026-07-10

### Ditambahkan
- CSS variables warna dark & light mode persis sesuai AGENTS.md §5.1, via selector `[data-theme="dark"]` dan `[data-theme="light"]`. Accent colors (`--accent-magenta`, `--accent-orange`, `--accent-purple`) didefinisikan di `:root` (shared).
- Tailwind v4 `@theme inline` meng-expose semua design tokens sebagai utility class (`bg-bg-base`, `text-text-primary`, `bg-accent-magenta`, `font-display`, `font-body`, `font-mono`, dll).
- Inline script di root layout men-set `data-theme` di `<html>` SEBELUM hydration — baca format persist Zustand dari localStorage, fallback ke `prefers-color-scheme`, default `"dark"`. `suppressHydrationWarning` di `<html>` untuk menghindari mismatch.
- `store/themeStore.ts` — Zustand store (persisted ke localStorage key `"genjreng-theme"`) dengan state `theme` dan fungsi `setTheme` / `toggle` yang juga sync DOM attribute.
- `components/ThemeToggle.tsx` — client component tombol dark/light toggle (lucide-react `Sun`/`Moon` icon).
- `components/GlassSurface.tsx` — wrapper reusable yang menerapkan `.glass-surface` (backdrop-filter blur+saturate, bg elevated, border subtle). Menerima `children`, `className`, dan `as` prop.
- `components/LiquidDistortionLayer.tsx` — layer dekoratif SVG feTurbulence + feDisplacementMap dengan animasi pelan pada `baseFrequency` via `requestAnimationFrame`. Menerima `colors` (array CSS color) atau `imageUrl`, unique `id` untuk filter. `pointer-events: none`, tidak menerima children — sesuai aturan keras §5.3 poin 4.
- `.glass-surface` dan `.liquid-layer` class di `globals.css`.
- `app/design-preview/page.tsx` — halaman verifikasi visual sementara: gradient 3-aksen → LiquidDistortionLayer → GlassSurface card + ThemeToggle + sampel tipografi + swatch warna.

### File yang dibuat/diubah
- `app/globals.css` [MODIFIED — full design system tokens]
- `app/layout.tsx` [MODIFIED — inline theme script + suppressHydrationWarning]
- `store/themeStore.ts` [NEW]
- `components/ThemeToggle.tsx` [NEW]
- `components/GlassSurface.tsx` [NEW]
- `components/LiquidDistortionLayer.tsx` [NEW]
- `app/design-preview/page.tsx` [NEW]

### Catatan
- `next build` berhasil tanpa error.
- Halaman `/design-preview` bersifat sementara, bisa dihapus di stage akhir.
- Body element kini menggunakan `bg-bg-base text-text-primary font-body` dari design token.

---

## [Stage 1] - Verifikasi Environment & Setup Awal - 2026-07-10

### Ditambahkan
- Verifikasi environment: Next.js 16.2.10, App Router, TypeScript aktif, Tailwind CSS v4 sudah terpasang — semua sesuai asumsi AGENTS.md bagian 2, tidak perlu penyesuaian.
- Install dependency: `zustand`, `lucide-react`.
- `.env.local` dengan `NEXT_PUBLIC_API_BASE_URL=http://localhost:8000/api/v1`.
- Setup `next/font` untuk 3 font: **Space Grotesk** (display), **Inter** (body), **IBM Plex Mono** (utility). CSS variable: `--font-display`, `--font-body`, `--font-mono`.
- Struktur folder dasar: `app/`, `components/`, `store/`, `lib/`, `types/`.
- `types/api.ts` berisi interface `ApiSuccessResponse<T>`, `ApiErrorResponse`, `ApiResponse<T>`, `PaginationMeta`, `ApiPaginatedResponse<T>` berdasarkan format di API.md.
- `API.md` disalin dari folder backend (`genjreng/`) ke root frontend karena belum ada.
- `app/page.tsx` disederhanakan menjadi placeholder minimal (tanpa UI logic).
- `app/globals.css` diupdate untuk referensi font variable baru, menghapus referensi Geist default.

### File yang dibuat/diubah
- `.env.local` [NEW]
- `API.md` [NEW — salin dari backend]
- `types/api.ts` [NEW]
- `store/.gitkeep` [NEW]
- `lib/.gitkeep` [NEW]
- `components/.gitkeep` [NEW]
- `app/layout.tsx` [MODIFIED — font setup]
- `app/globals.css` [MODIFIED — font variable]
- `app/page.tsx` [MODIFIED — minimal placeholder]

### Catatan
- **General Sans tidak tersedia di Google Fonts**, diganti **Space Grotesk** sebagai alternatif geometric sans-serif yang tersedia. Alasan: Space Grotesk memiliki karakter geometris serupa, tersedia di Google Fonts, dan cocok untuk display/heading usage.
- `next build` berhasil tanpa error.

---

## [Stage 0] - Inisialisasi Proyek - 2026-07-10

### Ditambahkan
- Proyek Next.js default berhasil dibuat dengan nama `genjreng_frd`.
- AGENTS.md dibuat sebagai pakem utama proyek (termasuk sistem desain Apple Music + liquid glass).
- CHANGELOG.md (file ini) dibuat sebagai memori AI.
- API.md (dokumentasi backend) diletakkan di root project sebagai kontrak data.

### File yang dibuat/diubah
- `AGENTS.md`
- `CHANGELOG.md`

### Catatan
- Backend Genjreng (Laravel) sudah berjalan terpisah, base URL API akan dikonfirmasi di Stage 1.
- Belum ada halaman, komponen, atau store yang dibuat.
- Siap lanjut ke **Stage 1: Verifikasi Environment & Setup Awal**.
