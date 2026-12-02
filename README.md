# Galeri Sekolah OS

Aplikasi galeri sekolah bergaya desktop OS (Windows 7-like) berbasis Laravel 12 + Vite.
Ditujukan untuk **SMK TI Dwiguna**.

## Fitur

- Desktop environment imersif: window manager, taskbar, start menu, terminal (`gso-sh`), notepad, guestbook, pengaturan.
- Galeri media dengan album per kompetensi keahlian (MPLB, PPLG, TKRO, TBSM), like, dan komentar.
- Drive explorer:
  - **C:** → `storage/app/public/c/` (file sistem, bisa diisi sendiri)
  - **D:** → `storage/app/public/` (file media & dokumen)
- Panel admin untuk upload foto, kelola album, dan moderasi komentar.
- Easter egg: ketik `osver` di terminal untuk membuka window kredit.

## Kebutuhan

- PHP ^8.2 + ekstensi Laravel standar
- Composer
- Node.js + npm
- MariaDB atau MySQL

## Setup

```bash
# 1. Install dependency PHP & JS
composer install
npm install

# 2. Siapkan environment
cp .env.example .env
php artisan key:generate

# 3. Atur database di .env, contoh:
#    DB_CONNECTION=mariadb
#    DB_HOST=127.0.0.1
#    DB_PORT=3306
#    DB_DATABASE=galeri_sekolah
#    DB_USERNAME=root
#    DB_PASSWORD=

# 4. Buat database kosong, lalu migrasi + seed
php artisan migrate:fresh --seed

# 5. Link storage publik (/storage -> storage/app/public)
php artisan storage:link

# 6. Build asset frontend
npm run build
# atau untuk development dengan hot reload:
# npm run dev

# 7. Jalankan server
php artisan serve
```

Buka http://localhost:8000

## Admin

`php artisan migrate:fresh --seed` menjalankan `AdminSeeder` yang membuat akun admin:

- Email: `admin@galeri.test`
- Password: `admin123`

**Penting:** ganti password/hapus akun ini sebelum deploy. Akses admin di `/admin`.

## Struktur media

| Lokasi | Fungsi |
|---|---|
| `storage/app/public/gallery/` | Foto galeri (dipakai aplikasi Galeri) |
| `storage/app/public/gallery/uploads/` | Upload dari panel admin |
| `storage/app/public/c/` | Isi drive **C:** di desktop |
| `storage/app/public/` (lainnya) | Isi drive **D:** di desktop |

File di `storage/app/public/c` dan `storage/app/public` otomatis muncul di explorer C: dan D:.

## Testing

```bash
php artisan test
```
