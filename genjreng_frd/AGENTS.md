<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# AGENTS.md — Genjreng Frontend (genjreng_frd)

Dokumen ini adalah **pakem utama** proyek frontend. Semua AI agent (Codex) WAJIB membaca dokumen ini, CHANGELOG.md, dan **API.md** (di root project) sebelum mengerjakan instruksi apa pun.

---

## 1. Tentang Proyek

**Genjreng Frontend** adalah web client untuk platform streaming musik Genjreng, mengonsumsi REST API backend Laravel (dokumentasi lengkap ada di `API.md` — jadikan itu SATU-SATUNYA sumber kebenaran untuk shape request/response, jangan menebak field).

Arah visual: **Apple Music**, dengan aksen signature **frosted glass yang mendistorsi** ("liquid glass") — bukan blur datar biasa. Mendukung **dark mode** dan **light mode** penuh.

---

## 2. Environment & Asumsi Teknis

| Item | Value |
|---|---|
| Framework | Next.js (App Router, terbaru dari `create-next-app`) |
| Bahasa | TypeScript |
| Styling | Tailwind CSS |
| State management | Zustand (untuk auth session & player global) |
| Font loading | `next/font` |
| Icon | lucide-react |
| API base URL | env `NEXT_PUBLIC_API_BASE_URL`, default `http://localhost:8000/api/v1` |
| Auth | Bearer token dari Sanctum (bukan cookie SPA) — token disimpan di localStorage via Zustand persist, dikirim manual lewat header `Authorization` di setiap request privat |

Stage 1 WAJIB verifikasi asumsi di atas (versi Next.js aktual, App Router vs Pages Router, Tailwind sudah ada atau belum) dan sesuaikan kalau berbeda — catat penyesuaian di CHANGELOG.md.

> Catatan trade-off: token di localStorage rentan XSS dibanding httpOnly cookie, tapi dipilih untuk MVP karena backend Sanctum ini token-based (bukan cookie-based SPA auth) dan menyederhanakan development. Jangan ubah pendekatan ini tanpa instruksi eksplisit.

---

## 3. Prinsip Kerja AI Agent (WAJIB DIPATUHI)

1. **Satu stage, satu tugas.** Kerjakan HANYA stage yang diinstruksikan. Jangan mengerjakan stage lain meskipun terlihat "sekalian bisa".
2. **Baca CHANGELOG.md dan API.md dulu** sebelum memulai stage baru. Jangan membuat ulang komponen/store yang sudah ada.
3. **Update CHANGELOG.md setelah selesai**, format di bagian 8.
4. **API.md adalah kontrak.** Semua field request/response, endpoint, dan auth requirement mengikuti API.md persis. Kalau ada kebutuhan UI yang datanya tidak tersedia di API.md, catat sebagai "Catatan/Keterbatasan" di CHANGELOG.md, jangan mengarang endpoint baru.
5. **Jangan install package baru** di luar yang disebutkan di AGENTS.md/prompt, kecuali dijelaskan alasannya dan dicatat di CHANGELOG.md.
6. **Distorsi liquid glass HANYA di layer dekoratif** (background blur/warna di balik panel), TIDAK PERNAH diterapkan ke teks, tombol, input, atau elemen interaktif apa pun — ini aturan aksesibilitas, bukan opsional.
7. Kalau instruksi ambigu, ambil keputusan paling minimal & konsisten dengan sistem desain di bagian 5, lalu catat asumsi di CHANGELOG.md.

---

## 4. Konvensi Kode

- Struktur folder App Router: `app/(routes)/...`, komponen reusable di `components/`, komponen khusus per fitur boleh co-located di folder route-nya.
- State global: `store/authStore.ts` (session/token/user), `store/playerStore.ts` (queue, current song, play state, volume).
- API client: satu file `lib/api.ts` berisi fetch wrapper (base URL, auto-attach Bearer token, auto-parse `success/message/data/errors`, throw error terstruktur kalau `success: false`). SEMUA pemanggilan API lewat wrapper ini, jangan `fetch` mentah tersebar di komponen.
- Penamaan: komponen `PascalCase.tsx`, hook custom `useXxx.ts`, file utilitas `camelCase.ts`.
- Client component (`"use client"`) hanya untuk bagian yang benar-benar butuh interaktivitas (player, form, toggle theme). Halaman list/detail yang read-only sebisa mungkin Server Component + fetch di server.
- Loading & error state WAJIB ada di setiap halaman yang fetch data (skeleton/loading state, bukan blank screen; error state bukan hanya `console.error`).

---

## 5. Sistem Desain (WAJIB DIIKUTI PERSIS)

### 5.1 Warna

**Dark mode (default):**
```
--bg-base: #08080A
--bg-elevated: rgba(255,255,255,0.04)
--border-subtle: rgba(255,255,255,0.10)
--text-primary: #F5F5F7
--text-secondary: rgba(245,245,247,0.62)
```

**Light mode:**
```
--bg-base: #F5F5F7
--bg-elevated: rgba(255,255,255,0.72)
--border-subtle: rgba(10,10,12,0.08)
--text-primary: #0A0A0C
--text-secondary: rgba(10,10,12,0.60)
```

**Aksen (sama di kedua mode, dipakai TERBATAS — untuk blob gradient di balik glass, progress bar, dan highlight kecil, BUKAN untuk background besar/teks panjang):**
```
--accent-magenta: #FA2D48
--accent-orange: #FF6B35
--accent-purple: #B341F0
```

Gunakan `data-theme="dark"` / `data-theme="light"` di elemen `<html>`, di-set lewat inline script di root layout SEBELUM hydration (cegah flash tema salah). Default ikuti `prefers-color-scheme`, lalu override dari localStorage kalau user pernah memilih manual.

### 5.2 Tipografi

| Peran | Font | Pemakaian |
|---|---|---|
| Display | General Sans (via `next/font` / Fontshare) | Hero title, judul lagu besar di Now Playing, judul halaman |
| Body/UI | Inter | Semua teks UI, label, deskripsi, form |
| Utility/Mono | IBM Plex Mono | Durasi lagu, track number, timestamp — WAJIB tabular figures agar rata |

Display dipakai TERBATAS di judul besar saja, jangan di body text panjang.

### 5.3 Signature Element — "Liquid Glass" Distortion

Ini elemen visual pembeda utama proyek. Teknik:

1. Panel kaca dasar (player bar, modal, card Now Playing, sidebar saat overlay di mobile):
```css
.glass-surface {
  background: var(--bg-elevated);
  backdrop-filter: blur(40px) saturate(180%);
  -webkit-backdrop-filter: blur(40px) saturate(180%);
  border: 1px solid var(--border-subtle);
}
```
2. Di BALIK panel kaca (bukan di teks/kontrolnya), render layer blur warna dari cover art aktif (atau gradient 3-aksen sebagai fallback saat belum ada lagu diputar), lalu terapkan filter distorsi SVG ke layer itu saja:
```html
<svg width="0" height="0" style="position:absolute">
  <filter id="liquid-distort">
    <feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="7" result="noise" />
    <feDisplacementMap in="SourceGraphic" in2="noise" scale="18" xChannelSelector="R" yChannelSelector="G" />
  </filter>
</svg>
```
```css
.liquid-layer {
  filter: url(#liquid-distort);
  /* layer ini HANYA berisi blur image/gradient warna, tidak ada teks/anak elemen interaktif */
}
```
3. Animasikan pelan dengan mengubah `baseFrequency` atau `seed` via requestAnimationFrame/CSS custom property setiap beberapa detik — efeknya warna di balik kaca terasa "mengalir", bukan statis.
4. **ATURAN KERAS**: `.liquid-layer` tidak boleh membungkus teks, tombol, input, atau apa pun yang perlu dibaca/diklik. Selalu posisikan sebagai layer terpisah di `z-index` di bawah konten glass, dengan `pointer-events: none`.

Dipakai di: bottom player bar, Now Playing full-screen view (Stage 12), modal konfirmasi, card featured di halaman Home. JANGAN dipakai di semua card secara massal — sesuai prinsip "spend boldness in one place", cukup di area-area kunci di atas.

### 5.4 Layout

- Desktop (≥1024px): sidebar kiri tetap (Home, Search, Library/Playlist, Liked Songs, History, Admin kalau role admin) + area konten scroll + player bar fixed di bawah (full width, glass surface).
- Tablet/Mobile (<1024px): sidebar jadi bottom tab bar minimal (Home, Search, Library, Now Playing), player bar versi ringkas di atas tab bar, tap untuk expand ke Now Playing full-screen.
- Breakpoint: mobile <768px, tablet 768–1023px, desktop ≥1024px.

ASCII sketsa layout desktop:
```
+--------+--------------------------------------+
|        |                                      |
| Sidebar|         Konten (scroll)               |
| (glass |                                      |
|  opsi) |                                      |
|        |                                      |
+--------+--------------------------------------+
|        Player Bar (glass, liquid distort)     |
+------------------------------------------------+
```

---

## 6. Peran & Akses

- Route publik (tanpa login): Home, Search, detail Album/Artist, halaman Login/Register.
- Route WAJIB login: Playlist (list/detail/kelola), Liked Songs, Play History, Profil.
- Route WAJIB role `admin`: `/admin/*` (kelola Genre, Artist, Album, Song) — redirect ke Home dengan pesan kalau user non-admin mencoba akses.
- Streaming audio (`GET /songs/{id}/stream`) bisa diakses tanpa login sesuai API.md, jadi pemutaran musik dasar tidak butuh auth — auth baru dibutuhkan untuk playlist/like/history.

---

## 7. Definition of Done per Stage

1. Semua file yang diminta dibuat/diubah sesuai instruksi.
2. `npm run build` (atau `next build`) tidak error.
3. Tidak ada endpoint yang dipanggil di luar yang terdokumentasi di API.md.
4. Dark mode dan light mode sama-sama dicek (kalau stage tersebut menyentuh UI).
5. CHANGELOG.md sudah diupdate.
6. Tidak ada kode dari stage lain yang ikut dikerjakan.

---

## 8. Format Entry CHANGELOG.md

```
## [Stage X] - Judul Stage - YYYY-MM-DD
### Ditambahkan
- ...
### File yang dibuat/diubah
- ...
### Catatan
- ...
```

Entry terbaru selalu ditambahkan di **paling atas** CHANGELOG.md.
