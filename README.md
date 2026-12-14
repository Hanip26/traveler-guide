# Teyvat Database

Aplikasi web komunitas/fan-made untuk database **Genshin Impact** (karakter, senjata, artifact, material, build, komposisi tim, dan tier list).

> **Disclaimer:** Proyek ini bersifat fan-made/komunitas dan **bukan produk resmi HoYoverse**. Tidak ada afiliasi resmi dengan HoYoverse atau COGNOSPHERE.

---

## Arsitektur & Teknologi
- **Frontend**: React, TypeScript, Vite, Tailwind CSS, React Router, Lucide React
- **Backend**: Bun Runtime, TypeScript, Hono, Zod
- **Database**:
  - Skema & migrasi MySQL + Drizzle ORM (`backend/src/db/schema.mysql.ts`, `backend/migrations/0001_initial_mysql.sql`)
  - Dukungan fallback embedded SQLite (`bun:sqlite`) untuk menjalankan proyek secara cepat tanpa server MySQL eksternal (`DB_DRIVER=sqlite` di `.env`)
- **Integrasi Data Eksternal**: Adapter `YattaAdapter` (`https://gi.yatta.moe/api/v2/en`) dengan validasi Zod, retry/timeout, dan pemisahan tegas antara *game reference data* dan *editorial data*.

---

## Cara Menjalankan Secara Lokal

### 1. Jalankan Backend API (Terminal 1)
```powershell
cd C:\Users\wilif\.gemini\antigravity\scratch\teyvat-database\backend
bun install
bun run dev
```
Pada startup pertama dengan database kosong, backend otomatis melakukan migrasi, seeding awal, dan sinkronisasi data dari Yatta API ke database lokal, lalu berjalan di `http://localhost:3001`.

### 2. Jalankan Frontend Web (Terminal 2)
```powershell
cd C:\Users\wilif\.gemini\antigravity\scratch\teyvat-database\frontend
bun install
bun run dev
```
Buka URL dari Vite (`http://localhost:5173`). Vite mem-proxy seluruh request `/api/*` ke backend `http://localhost:3001`.

### Menggunakan MySQL (Opsional / Produksi)
Salin `backend/.env.example` menjadi `backend/.env`, lalu ubah:
```env
DB_DRIVER=mysql
MYSQL_HOST=127.0.0.1
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=your_password
MYSQL_DATABASE=teyvat_database
```
Kemudian jalankan `bun run db:migrate` dan `bun run db:seed` di folder `backend/`.

---

## Dokumentasi
- [SRS.md](docs/SRS.md)
- [ERD.md](docs/ERD.md)
- [API.md](docs/API.md)
