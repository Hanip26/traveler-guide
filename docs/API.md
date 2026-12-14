# REST API Documentation — Teyvat Database

Base URL lokal: `http://localhost:3001/api`

Seluruh endpoint mengembalikan format JSON terstandar:
```json
{
  "ok": true,
  "data": "...",
  "meta": { "page": 1, "limit": 24, "total": 100, "totalPages": 5 }
}
```
Jika terjadi error:
```json
{
  "ok": false,
  "error": { "code": "NOT_FOUND", "message": "Deskripsi error" }
}
```

---

## Health & Statistik Ringkas
- `GET /api/health` — Memeriksa status server dan driver database aktif (`sqlite` / `mysql`).
- `GET /api/stats` — Ringkasan jumlah karakter, senjata, artifact, material, versi aktif, dan 5 log sinkronisasi terbaru.

## Autentikasi Admin
- `POST /api/auth/login` — Body `{ email, password }`. Mengembalikan `{ token, user }`.
- `GET /api/auth/me` *(Header `Authorization: Bearer <token>`)* — Informasi admin yang sedang login.

## Characters
- `GET /api/characters` — Query opsional: `q`, `element`, `weaponType`, `rarity`, `sort` (`name-asc|name-desc|rarity-desc|rarity-asc`), `page`, `limit`.
- `GET /api/characters/:idOrSlug` — Detail karakter (stat dasar, skills, constellations, material ascension, dan builds editorial terkait). Jika detail belum tersinkronisasi (`detail_synced = 0`), backend otomatis mengambil & menyimpan detail dari adapter eksternal.
- `POST /api/characters` *(Admin)* — Tambah karakter manual.
- `PATCH /api/characters/:id` *(Admin)* — Perbarui karakter.
- `DELETE /api/characters/:id` *(Admin)* — Hapus karakter.

## Weapons
- `GET /api/weapons` — Query opsional: `q`, `weaponType`, `rarity`, `sort`, `page`, `limit`.
- `GET /api/weapons/:idOrSlug` — Detail senjata (Base ATK, secondary stat, passive, refinements R1–R5, materials).
- `POST /api/weapons` *(Admin)* / `DELETE /api/weapons/:id` *(Admin)*.

## Artifacts
- `GET /api/artifacts` — Query opsional: `q`, `maxRarity`, `sort`, `page`, `limit`.
- `GET /api/artifacts/:idOrSlug` — Detail artifact set (2-piece, 4-piece, pieces, karakter terkait yang terhubung di editorial builds).
- `POST /api/artifacts` *(Admin)* / `DELETE /api/artifacts/:id` *(Admin)*.

## Materials
- `GET /api/materials` — Query opsional: `q`, `category`, `page`, `limit`.
- `POST /api/materials` *(Admin)* / `DELETE /api/materials/:id` *(Admin)*.

## Builds & Team Compositions *(Editorial Data)*
- `GET /api/builds` — Daftar build karakter (opsional filter `characterId`).
- `POST /api/builds` *(Admin)* / `DELETE /api/builds/:id` *(Admin)*.
- `GET /api/teams` — Daftar komposisi tim beserta anggota & peran.
- `POST /api/teams` *(Admin)* / `DELETE /api/teams/:id` *(Admin)*.

## Tier Lists *(Editorial Data)*
- `GET /api/tier-lists` — Daftar tier list beserta item karakter (opsional filter `mode`: `general|abyss|role`).
- `POST /api/tier-lists/items` *(Admin)* — Menambah/memperbarui posisi karakter pada tier list.
- `DELETE /api/tier-lists/items/:id` *(Admin)*.

## Game Versions & Sinkronisasi
- `GET /api/versions` — Daftar versi game.
- `POST /api/versions` *(Admin)* — Tambah versi game.
- `GET /api/sync/status` *(Admin)* — Status `data_sources` dan 20 `sync_logs` terbaru.
- `POST /api/sync/run` *(Admin)* — Menjalankan sinkronisasi manual dari sumber data eksternal ke database lokal (tidak menimpa data editorial).
