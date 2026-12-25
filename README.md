# Ruang Dengar

Pemandu memilih perangkat audio untuk pemula, dibangun dari data **Kitab Audio** karya Fernanda Gunsan
(https://docs.google.com/spreadsheets/d/1KXDCrMErS1ZjjJhxjTYqNax1bjWWl4peXv0eaLMlxVc). Tidak berafiliasi dengan pembuat kitab.

## Cara kerja
- `server/index.mjs` (Express) mengunduh spreadsheet sebagai .xlsx, menormalkan datanya (`server/normalize.mjs`),
  lalu menyajikan `/api/catalog`. Sinkron otomatis tiap `SYNC_INTERVAL_HOURS` jam (default 6).
- Jika spreadsheet tidak bisa diakses, server memakai cache terakhir di `DATA_DIR`, lalu `server/snapshot.json`.
- Frontend React (Vite) ada di `src/`, dibuild ke `dist/` dan disajikan oleh server yang sama.

## Menjalankan
```
npm install
npm run build
npm start            # http://localhost:3000
```
Pengembangan: `npm start` di satu terminal, `npm run dev` di terminal lain (Vite mem-proxy `/api`).

## Environment
| Variabel | Default | Keterangan |
|---|---|---|
| `PORT` | 3000 | Port HTTP |
| `SHEET_ID` | id Kitab Audio | Spreadsheet sumber (harus bisa dibuka publik) |
| `SYNC_INTERVAL_HOURS` | 6 | Jeda sinkron |
| `DATA_DIR` | `./data` | Lokasi cache katalog |

## Deploy (Coolify)
Build pack **Dockerfile**, port **3000**. Opsional: volume persisten ke `/app/data`.
Perbarui snapshot bawaan: `npm run snapshot -- path/ke/kitab.xlsx server/snapshot.json`.

Deploy otomatis: setiap push ke `main` memicu webhook GitHub → Coolify, lalu Coolify membangun ulang situs.
Cache katalog disimpan di volume permanen `/app/data`.

## Desain antarmuka
Tema editorial hi-fi memakai ivory, charcoal, copper, tipografi Jost, dan komponen yang responsif. Hero headphone adalah ilustrasi konsep generatif, bukan foto atau rekomendasi model tertentu. Katalog, rekomendasi, perbandingan, dan lab suara tetap memakai sumber data dan perhitungan sebelumnya.
