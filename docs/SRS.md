# Software Requirements Specification (SRS) — Teyvat Database

> **Status Dokumen:** Fase 1 — Baseline Kebutuhan Sistem  
> **Proyek:** Teyvat Database (Genshin Impact Community Database & Tier List)  
> **Disclaimer:** Proyek ini merupakan platform komunitas/fan-made dan **bukan produk resmi HoYoverse**. Tidak ada afiliasi resmi dengan HoYoverse/COGNOSPHERE.

---

## 1. Tujuan & Ruang Lingkup

**Teyvat Database** adalah aplikasi web full-stack untuk membantu pemain Genshin Impact menemukan informasi terstruktur mengenai:
- Karakter (profil dasar, stat, talent, constellation, passive, material ascension)
- Senjata (weapon stats, passive, refinement, sumber material)
- Artifact sets (efek 2-piece, 4-piece, pieces)
- Material (ascension, talent, weapon, local specialty, boss/enemy drops)
- Rekomendasi build karakter & komposisi tim (*editorial data*)
- Tier list berbasis konteks/mode evaluasi (*editorial data*)

Aplikasi memisahkan secara tegas:
1. **Game Reference Data**: data referensi game (karakter, senjata, artifact, material) yang dapat disinkronkan dari sumber eksternal terverifikasi (kandidat awal: Genshin.dev) atau dikelola admin.
2. **Editorial Data**: rekomendasi build, komposisi tim, catatan penggunaan, dan tier list yang dikelola secara manual oleh admin/editor dan **tidak boleh tertimpa** oleh proses sinkronisasi API.

---

## 2. Arsitektur & Teknologi

- **Frontend**: React, TypeScript, Vite, Tailwind CSS, React Router, Lucide React
- **Backend**: Bun Runtime, TypeScript, Hono, Zod
- **Database**: MySQL dengan Drizzle ORM (`mysql2`)
- **Prinsip Arsitektur**:
  - Pemisahan tegas antara frontend SPA dan backend REST API.
  - Frontend tidak pernah mengakses database secara langsung dan tidak melakukan polling langsung ke API game eksternal.
  - Seluruh kredensial dan konfigurasi sensitif disimpan melalui environment variable.
  - Validasi input diterapkan di frontend (UX) maupun backend (keamanan & integritas data).

---

## 3. Aktor & Hak Akses

1. **Pengguna Publik (Guest / Player)**:
   - Menjelajah Home, Characters, Character Detail, Weapons, Artifacts, Materials, Builds, Team Compositions, dan Tier List.
   - Menggunakan fitur pencarian global, filter, sorting, dan pagination.
2. **Administrator**:
   - Login/logout ke Admin Dashboard (autentikasi berbasis password hash aman).
   - Mengelola *game reference data* (CRUD karakter, senjata, artifact, material) dan *editorial data* (build, team composition, tier list).
   - Mengelola versi game, sumber data eksternal, serta memicu dan memantau log sinkronisasi.

---

## 4. Kebutuhan Fungsional

### 4.1 Halaman Publik
- **FR-01 Home**: Hero section ("Explore Teyvat"), deskripsi platform, CTA ke Character Database & Tier List, karakter pilihan, ringkasan statistik database (jika tersedia), informasi versi game/pembaruan terbaru dari sistem.
- **FR-02 Characters**: Grid karakter dengan portrait, nama, elemen, rarity, dan jenis senjata; pencarian nama; filter elemen (`Pyro`, `Hydro`, `Anemo`, `Electro`, `Dendro`, `Cryo`, `Geo`), rarity (`4★`, `5★`), jenis senjata (`Sword`, `Claymore`, `Polearm`, `Bow`, `Catalyst`); sorting nama/rarity; pagination; loading/empty/error states.
- **FR-03 Character Detail**: Informasi lengkap karakter, statistik dasar & ascension, talents/skills, constellations, passive talents, material ascension/talent, rekomendasi build (senjata, artifact, main/substat, team composition, catatan, versi game). Atribut yang belum tersedia wajib menampilkan label **"Data belum tersedia"**.
- **FR-04 Weapons**: Daftar & detail senjata (nama, gambar, jenis, rarity, base ATK, secondary stat, passive, refinement, sumber material), dengan search, filter, dan sorting.
- **FR-05 Artifacts**: Daftar & detail artifact set (nama, gambar, efek 2-piece, efek 4-piece, daftar pieces, karakter terkait yang terverifikasi di database), dengan filter & pencarian.
- **FR-06 Materials**: Daftar material berdasarkan kategori (`Character Ascension`, `Talent Level-Up`, `Weapon Ascension`, `Local Specialty`, `Common Enemy Drops`, `Boss Drops`) dengan pencarian & filter kategori.
- **FR-07 Builds & Team Composition**: Daftar build (karakter, senjata, artifact set, main/substats, talent priority, tim, catatan, versi/tanggal pembaruan) dan komposisi tim (nama tim, anggota, peran, sinergi, catatan).
- **FR-08 Tier List**: Pengelompokan tier (`SS`, `S`, `A`, `B`, `C`, dapat disesuaikan admin), konteks/mode evaluasi (mis. General Use, Spiral Abyss, Role), versi game, tanggal pembaruan, catatan penilaian, filter elemen/role/mode, serta disclaimer bahwa tier list adalah evaluasi editorial komunitas, bukan peringkat resmi HoYoverse.

### 4.2 Admin Dashboard
- **FR-09 Autentikasi Admin**: Login & logout terproteksi; password di-hash dengan algoritma aman; tautan Admin hanya tampil untuk pengguna berhak akses.
- **FR-10 Manajemen Konten**: Dashboard ringkasan & CRUD dengan dialog konfirmasi hapus untuk Characters, Weapons, Artifacts, Materials, Builds, Team Compositions, Tier Lists, dan Game Versions.
- **FR-11 Sinkronisasi Data Eksternal**: Pengelolaan `data_sources`, trigger sinkronisasi manual, scheduler berkala, retry wajar, deduplikasi berbasis identifier stabil, dan pencatatan `sync_logs` (status, jumlah data diproses, waktu, pesan error).

---

## 5. Kebutuhan Non-Fungsional

- **NFR-01 Desain & Aksesibilitas**: Dark mode dominan (deep navy/charcoal) dengan aksen emas lembut, tipografi jelas, kontras memadai, warna elemen Genshin sebagai penanda kategori, responsif untuk desktop, tablet, dan mobile.
- **NFR-02 Keamanan**: Validasi query & body di backend, proteksi endpoint admin, sanitasi output terhadap XSS, parameterized query terhadap SQL injection, tidak mengekspos `.env`.
- **NFR-03 Performa & Keandalan**: Pagination untuk dataset besar, fallback gambar/placeholder saat aset tidak tersedia, penanganan timeout/error API eksternal tanpa menghapus data lokal yang sudah valid.
- **NFR-04 Kualitas Kode**: TypeScript ketat, komponen reusable tanpa duplikasi logika, pengujian fungsi penting, serta dokumentasi ERD (`docs/ERD.md`) dan API (`docs/API.md`).
