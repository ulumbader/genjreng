# Genjreng Monorepo

Repository ini menyimpan backend dan frontend Genjreng dalam satu monorepo untuk pengembangan lokal dengan Laragon. Push ke GitHub hanya digunakan untuk version control dan backup source code; aplikasi tidak di-deploy atau dipublikasikan ke internet.

## Struktur

| Folder | Isi | Runtime lokal |
| --- | --- | --- |
| `genjreng` | REST API Laravel | PHP 8.1.10, Laravel 10.50.2, MySQL |
| `genjreng_frd` | Web client Next.js | Next.js 16.2.10, Node.js |

Kedua aplikasi tetap memiliki dependency, konfigurasi, dan perintah masing-masing. Root repository hanya menyatukan version control dan dokumentasi kerja.

## Menjalankan backend

Pastikan MySQL Laragon aktif dan database `genjreng` tersedia.

```powershell
cd genjreng
composer install
Copy-Item .env.example .env
php artisan key:generate
php artisan storage:link
php artisan migrate
```

Jika file `.env` lokal sudah ada dan benar, jangan menimpanya dengan perintah `Copy-Item`.

Gunakan Apache Laragon dengan document root ke folder `genjreng/public` dan port
lokal `8001`, lalu restart Apache melalui Laragon. Sebelum migration yang
mengubah schema data existing, buat backup database terlebih dahulu. Jangan
memakai `migrate:fresh` atau `migrate:refresh`.

Untuk upload musik lokal, PHP yang dimuat Apache perlu memakai
`upload_max_filesize=100M`, `post_max_size=110M`,
`max_execution_time=300`, dan `max_input_time=300`.

Backend tersedia di `http://localhost:8001` dan API menggunakan prefix `http://localhost:8001/api/v1`.

## Menjalankan frontend

Buka terminal kedua dari root monorepo.

```powershell
cd genjreng_frd
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Jika `.env.local` sudah ada, jangan menimpanya. Frontend tersedia di `http://localhost:3000`.

## Batas repository

- Hanya folder root `music` yang memiliki metadata `.git`.
- Folder `genjreng` dan `genjreng_frd` bukan repository Git terpisah.
- File `.env`, dependency, cache, build output, log, dan storage lokal tidak masuk commit.
- Perubahan database tidak boleh menggunakan `migrate:fresh` atau `migrate:refresh` karena data lokal harus dipertahankan.
