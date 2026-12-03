# 04 — Relasi Antar File

Dokumen ini memetakan siapa mengimpor siapa. Gunakan tabel ini sebelum mengubah sebuah file: perubahan di lapisan bawah (`lib/`) biasanya berdampak ke banyak halaman.

## 1. Grafik Dependensi

```mermaid
flowchart TD
  subgraph dasar[Lapisan dasar]
    T[lib/types.ts]
    F[lib/format.ts]
    CSV[lib/csv.ts]
    C45[lib/c45.ts]
    R[lib/rule.ts]
  end

  subgraph algoritma[Algoritma]
    SAW[lib/saw.ts]
    NB[lib/naivebayes.ts]
  end

  subgraph data[Data & model]
    DB[lib/db.ts]
    MODEL[lib/model.ts]
    AN[lib/analytics.ts]
  end

  subgraph app[App]
    ACT[app/actions.ts]
    LAY[app/layout.tsx]
    P1[app/page.tsx]
    P2[app/data/page.tsx]
    P3[app/klasifikasi/page.tsx]
    P4[app/prioritas/page.tsx]
    P5[app/pendampingan/page.tsx]
    P6[app/laporan/page.tsx]
    API1[api/export/data]
    API2[api/export/prioritas]
  end

  subgraph comp[Components]
    UI[ui.tsx]
    NAV[nav.tsx]
    ICO[icons.tsx]
    BOB[bobot-form.tsx]
    SCR[screening-form.tsx]
    PEN[pendampingan-form.tsx]
    TREE[tree-view.tsx]
    PRINT[print-button.tsx]
  end

  R --> T
  SAW --> T
  NB --> C45
  DB --> T
  MODEL --> DB
  MODEL --> C45
  MODEL --> NB
  MODEL --> R
  MODEL --> T
  AN --> T
  AN --> R
  ACT --> DB
  ACT --> MODEL
  ACT --> C45
  ACT --> NB
  ACT --> T
  ACT --> F
  P1 --> DB
  P1 --> SAW
  P1 --> AN
  P1 --> MODEL
  P1 --> F
  P1 --> R
  P1 --> UI
  P2 --> DB
  P2 --> MODEL
  P2 --> C45
  P2 --> R
  P2 --> F
  P2 --> UI
  P3 --> MODEL
  P3 --> C45
  P3 --> R
  P3 --> UI
  P3 --> TREE
  P3 --> SCR
  P4 --> DB
  P4 --> SAW
  P4 --> R
  P4 --> F
  P4 --> UI
  P4 --> BOB
  P5 --> DB
  P5 --> SAW
  P5 --> R
  P5 --> F
  P5 --> UI
  P5 --> PEN
  P6 --> DB
  P6 --> AN
  P6 --> SAW
  P6 --> MODEL
  P6 --> F
  P6 --> UI
  P6 --> PRINT
  API1 --> DB
  API1 --> MODEL
  API1 --> C45
  API1 --> F
  API1 --> CSV
  API2 --> DB
  API2 --> SAW
  API2 --> R
  API2 --> F
  API2 --> CSV
  LAY --> NAV
  LAY --> ICO
  NAV --> ICO
  SCR --> ACT
  SCR --> UI
  PEN --> ACT
  PEN --> UI
  BOB --> SAW
  TREE --> MODEL
  TREE --> C45
  UI --> R
```

**Aturan arah:** `lib/` tidak mengimpor `app/` atau `components/`; `components/` tidak mengimpor database (kecuali `tree-view` yang hanya memakai fungsi label murni dari `model.ts`). `app/` boleh mengimpor semuanya.

## 2. Tabel Lengkap

| File | Imports | Imported by | Peran |
|---|---|---|---|
| `lib/types.ts` | — | saw, rule, db, model, analytics, actions, hampir semua halaman & komponen | tipe & konstanta domain |
| `lib/format.ts` | — | actions, 6 halaman, 2 route API | format angka/tanggal, masking |
| `lib/csv.ts` | — | 2 route API | escape + BOM CSV |
| `lib/c45.ts` | — | naivebayes, model, actions, data page, klasifikasi page, tree-view, route data | pohon, aturan, metrik, CV |
| `lib/rule.ts` | types | model, analytics, ui, dashboard, data, klasifikasi, prioritas, pendampingan, laporan, route prioritas | aturan BKKBN & rekomendasi |
| `lib/saw.ts` | types | dashboard, prioritas, pendampingan, laporan, route prioritas, bobot-form | skor & peringkat SAW |
| `lib/naivebayes.ts` | c45 | model, actions | pembanding Bernoulli NB |
| `lib/db.ts` | node:sqlite, node:fs, node:path, types, seed.json | model, actions, dashboard, data, prioritas, pendampingan, laporan, 2 route API | koneksi, skema, seeding, query |
| `lib/model.ts` | db, c45, naivebayes, types, rule | dashboard, data, klasifikasi, laporan, actions, route data, tree-view | training + cache + anomali |
| `lib/analytics.ts` | types, rule | dashboard, laporan | agregasi desa/faktor/RT |
| `app/actions.ts` | next/cache, db, model, c45, naivebayes, types, format | screening-form, pendampingan-form | server action skrining & simpan |
| `app/layout.tsx` | globals.css, nav, icons, next | Next.js (otomatis) | kerangka HTML |
| `app/page.tsx` | db, saw, analytics, format, types, rule, model, ui, icons, next/link | Next.js | dashboard |
| `app/data/page.tsx` | db, model, c45, rule, format, types, ui, icons, next/link | Next.js | tabel & detail keluarga |
| `app/klasifikasi/page.tsx` | model, c45, format, rule, types, ui, tree-view, screening-form, icons, next/link | Next.js | metrik, pohon, aturan, skrining |
| `app/prioritas/page.tsx` | db, saw, format, rule, types, ui, bobot-form, icons, next/link | Next.js | SAW & detail skor |
| `app/pendampingan/page.tsx` | db, saw, rule, format, types, ui, pendampingan-form, icons, next/link | Next.js | tindak lanjut |
| `app/laporan/page.tsx` | db, analytics, saw, model, format, types, rule, ui, print-button, icons | Next.js | rekap cetak |
| `app/api/export/data/route.ts` | db, model, c45, format, types, csv, next/server | browser (unduh) | CSV 949 baris |
| `app/api/export/prioritas/route.ts` | db, saw, rule, format, types, csv, next/server | browser (unduh) | CSV peringkat |
| `components/ui.tsx` | react, types, rule | 6 halaman, 2 form | komponen UI dasar |
| `components/nav.tsx` | next/link, next/navigation, icons | layout | sidebar & mobile nav |
| `components/icons.tsx` | react | nav, layout, halaman, form | ikon SVG |
| `components/bobot-form.tsx` | react, saw, icons | prioritas | editor bobot |
| `components/screening-form.tsx` | react, actions, types, ui, icons | klasifikasi | form skrining |
| `components/pendampingan-form.tsx` | react, actions, types, ui, icons | pendampingan | form catatan |
| `components/tree-view.tsx` | model, c45 | klasifikasi | render pohon rekursif |
| `components/print-button.tsx` | — | laporan | `window.print()` |
| `app/globals.css` | tailwindcss | layout | style global & print |
| `root/package.json` | — | npm/Next.js | dependensi & skrip |
| `root/next.config.ts` | next | Next.js | strict mode |
| `root/tsconfig.json` | — | tsc/Next.js | tipe & alias |
| `root/postcss.config.mjs` | @tailwindcss/postcss | Next.js | pipeline CSS |
| `root/.gitignore` | — | Git | file yang diabaikan |
| `data/seed.json` | — | db | 949 baris awal |

## 3. Rantai yang Paling Sering Dilalui

### Dashboard

```
app/page.tsx
  ├─ lib/db.ts ──────────────► SQLite
  ├─ lib/model.ts ───────────► c45 + naivebayes + rule + db
  ├─ lib/saw.ts ─────────────► types
  ├─ lib/analytics.ts ───────► rule + types
  └─ components/ui.tsx ──────► rule
```

### Klasifikasi

```
app/klasifikasi/page.tsx
  ├─ lib/model.ts (bundle)
  ├─ components/tree-view.tsx ─► model.featureLabel + c45.TreeNode
  └─ components/screening-form.tsx ─► app/actions.ts ─► model + c45 + nb
```

### Prioritas

```
app/prioritas/page.tsx
  ├─ lib/saw.ts (parseWeights, computeSaw, weightsToQuery)
  ├─ lib/rule.ts (faktor + rekomendasi)
  └─ components/bobot-form.tsx ─► tipe Kriteria
```

## 4. Dampak Jika Sebuah File Diubah

| File yang diubah | Dampak langsung | Yang harus diuji |
|---|---|---|
| `lib/types.ts` (`FITUR_MODEL`) | model, form skrining, CSV, pohon, semua halaman | training, jumlah checkbox, kolom CSV |
| `lib/c45.ts` | pohon, aturan, metrik, skrining, CSV data | akurasi, confusion, pohon, 4 anomali |
| `lib/saw.ts` | dashboard top 10, prioritas, pendampingan, laporan, CSV prioritas | tier 65/98/163, top 10, skor detail |
| `lib/rule.ts` | anomali, rekomendasi, chip faktor | jumlah anomali, teks program |
| `lib/db.ts` | semua halaman & API | seeding, query, reset DB |
| `lib/model.ts` | semua yang memakai model | cache, hyperparameter, metrik |
| `lib/analytics.ts` | dashboard & laporan | rekap desa, faktor, RT |
| `lib/format.ts` | tampilan nama/angka/tanggal, CSV | masking, persen, tanggal |
| `lib/csv.ts` | 2 CSV | escape, BOM, Excel |
| `app/actions.ts` | skrining & simpan pendampingan | validasi, pesan, revalidate |
| `app/layout.tsx` | semua halaman | sidebar, mobile, print |
| `app/globals.css` | semua halaman | print, tabel, font |
| `components/ui.tsx` | semua halaman | warna, layout, badge |
| `components/nav.tsx` | navigasi | menu aktif, route baru |
| `components/tree-view.tsx` | halaman klasifikasi | pohon dalam, label |
| `components/screening-form.tsx` | halaman klasifikasi | checkbox, hasil |
| `components/pendampingan-form.tsx` | halaman pendampingan | opsi jenis, pesan |
| `components/bobot-form.tsx` | halaman prioritas | slider, total, query |
| route API | tombol unduh | header, isi CSV |
| `data/seed.json` | database saat kosong | jumlah, label, anomali |

## 5. Siklus Impor yang Perlu Diwaspadai

- `app/actions.ts` ↔ `components/screening-form.tsx`: form mengimpor action, action tidak mengimpor form. Tidak ada siklus.
- `lib/model.ts` → `lib/db.ts` → `lib/types.ts`: satu arah.
- `components/tree-view.tsx` → `lib/model.ts` → `lib/db.ts`: `tree-view` adalah **server component**. Jangan menambahkan `"use client"` di sana, karena `node:sqlite` akan ikut ke bundle browser dan gagal.
- `components/ui.tsx` → `lib/rule.ts` → `lib/types.ts`: aman untuk server maupun client karena tidak menyentuh Node.

## 6. Cara Menelusuri Perubahan

1. Cari file dengan `grep` nama fungsi/konstanta.
2. Lihat bagian **Dipakai Oleh** di dokumen file tersebut.
3. Periksa tabel dampak di atas.
4. Jalankan `npm run build` (cek tipe) dan uji halaman terkait.
5. Jika menyentuh model, bandingkan metrik dan 4 anomali.
6. Jika menyentuh SAW, bandingkan tier dan top 10.
