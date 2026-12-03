# Dokumentasi SIPENTING

Dokumentasi teknis **Sistem Informasi Prioritas Pendampingan Stunting** — aplikasi Next.js yang menggabungkan klasifikasi **C4.5** dan perangkingan **SAW**.

Dokumentasi ini ditulis untuk **pembaca pemula**: setiap file source dijelaskan fungsinya, dependensinya, blok kode pentingnya, dan cara memodifikasinya dengan aman.

## Mulai dari Mana?

| Jika Anda… | Baca |
|---|---|
| Baru pertama kali | [00-overview](00-overview.md) |
| Ingin tahu alur data | [01-alur-sistem](01-alur-sistem.md) |
| Ingin memahami SAW | [02-konsep-saw](02-konsep-saw.md) |
| Ingin memahami C4.5 | [03-konsep-c45](03-konsep-c45.md) |
| Ingin tahu file mana memanggil file mana | [04-relasi-antar-file](04-relasi-antar-file.md) |
| Tidak paham istilah | [05-glosarium](05-glosarium.md) |
| Ingin mengubah kode tertentu | Dokumen di folder [`lib/`](lib/c45.md), [`app/`](app/page.md), [`components/`](components/ui.md) |

## Ringkasan Aplikasi

- **949 keluarga**, 4 desa, 40 RT/dusun.
- **326 berisiko** (34,4%), **279 belum didampingi**.
- **C4.5**: akurasi 99,58% (5-fold CV), pohon + aturan IF–THEN.
- **SAW**: 6 kriteria, bobot awal 30/20/15/10/15/10, kelas 65/98/163.
- **Naive Bayes**: pembanding, akurasi 93,47%.
- **SQLite** via `node:sqlite`, tanpa ORM.
- **Next.js 16 App Router** + React 19 + TypeScript + Tailwind v4.

## Cara Menjalankan Singkat

```bash
cd sipenting
npm install
npm run dev
```

Buka `http://localhost:3000`. Database dibuat otomatis dari `data/seed.json`.

## Struktur Dokumentasi

```
docs/
├─ README.md                     ← Anda di sini
├─ 00-overview.md                tujuan, stack, cara jalan
├─ 01-alur-sistem.md             alur end-to-end + sequence diagram
├─ 02-konsep-saw.md              teori + contoh hitung SAW
├─ 03-konsep-c45.md              teori + contoh hitung C4.5
├─ 04-relasi-antar-file.md       dependency graph + tabel dampak
├─ 05-glosarium.md               istilah teknis
├─ root/                         konfigurasi proyek
├─ app/                          route, halaman, action, API
├─ components/                   komponen UI & form
├─ lib/                          algoritma & lapisan data
└─ data/                         struktur seed
```

## Daftar Lengkap File

### Dokumen konsep

- [00 — Gambaran umum](00-overview.md)
- [01 — Alur sistem](01-alur-sistem.md)
- [02 — Konsep SAW](02-konsep-saw.md)
- [03 — Konsep C4.5](03-konsep-c45.md)
- [04 — Relasi antar file](04-relasi-antar-file.md)
- [05 — Glosarium](05-glosarium.md)

### Konfigurasi (`root/`)

- [package.json](root/package.json.md)
- [next.config.ts](root/next.config.ts.md)
- [tsconfig.json](root/tsconfig.json.md)
- [postcss.config.mjs](root/postcss.config.mjs.md)
- [.gitignore](root/gitignore.md)

### Aplikasi (`app/`)

- [layout.tsx](app/layout.md)
- [page.tsx (Dashboard)](app/page.md)
- [globals.css](app/globals.css.md)
- [actions.ts](app/actions.md)
- [data/page.tsx](app/data/page.md)
- [klasifikasi/page.tsx](app/klasifikasi/page.md)
- [prioritas/page.tsx](app/prioritas/page.md)
- [pendampingan/page.tsx](app/pendampingan/page.md)
- [laporan/page.tsx](app/laporan/page.md)
- [api/export/data/route.ts](app/api/export/data/route.md)
- [api/export/prioritas/route.ts](app/api/export/prioritas/route.md)

### Komponen (`components/`)

- [ui.tsx](components/ui.md)
- [nav.tsx](components/nav.md)
- [icons.tsx](components/icons.md)
- [bobot-form.tsx](components/bobot-form.md)
- [screening-form.tsx](components/screening-form.md)
- [pendampingan-form.tsx](components/pendampingan-form.md)
- [tree-view.tsx](components/tree-view.md)
- [print-button.tsx](components/print-button.md)

### Library (`lib/`)

- [c45.ts](lib/c45.md) — inti algoritma C4.5
- [saw.ts](lib/saw.md) — inti algoritma SAW
- [naivebayes.ts](lib/naivebayes.md) — pembanding
- [db.ts](lib/db.md) — SQLite & seeding
- [model.ts](lib/model.md) — orkestrasi training
- [analytics.ts](lib/analytics.md) — agregasi laporan
- [rule.ts](lib/rule.md) — aturan BKKBN
- [types.ts](lib/types.md) — tipe & konstanta
- [format.ts](lib/format.md) — format & masking
- [csv.ts](lib/csv.md) — ekspor CSV

### Data (`data/`)

- [seed.json](data/seed.md) — struktur 949 baris

## Konvensi Dokumen

Setiap dokumen file memakai sembilan bagian:

1. **Ringkasan** — satu paragraf tentang peran file.
2. **Jenis File** — server/client/utility/konfigurasi.
3. **Dependensi** — impor dari dalam dan luar proyek.
4. **Dipakai Oleh** — pemanggil langsung.
5. **Penjelasan Fungsi / Komponen** — API dan perilaku.
6. **Penjelasan Kode Per Blok** — kutipan 10–15 baris penting.
7. **Alur Eksekusi** — diagram Mermaid.
8. **Hubungan dengan File Lain** — efek perubahan.
9. **Tips Modifikasi** — saran aman dan jebakan.

Dokumen algoritma ([SAW](02-konsep-saw.md), [C4.5](03-konsep-c45.md)) menambahkan rumus, pemetaan rumus → kode, dan contoh hitung manual.

## Catatan Privasi

Data di `data/seed.json` memuat nama asli. Aplikasi menyamarkan nama secara default (`D*** R***`), tetapi parameter `?real=1` membuka nama asli **tanpa autentikasi**. Jangan menjalankan demo publik dengan data nyata tanpa persetujuan mitra.

## Catatan Versi

- Dokumentasi ini mencerminkan kode di folder `sipenting/` pada kondisi terakhir.
- File generated (`next-env.d.ts`, `.next/`, `node_modules/`, `package-lock.json`) dan database `.db*` tidak didokumentasikan.
- Skrip riset di luar aplikasi (`scripts/`, `report/`) di luar cakupan; disebut singkat di [00-overview](00-overview.md).
