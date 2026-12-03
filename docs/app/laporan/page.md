# app/laporan/page.tsx

## 1. Ringkasan

Halaman **Laporan** (`/laporan`) yang menyusun rekapitulasi siap cetak: ringkasan eksekutif, rekap per desa, prevalensi faktor, distribusi pendampingan, rekomendasi program per desa, 15 RT dengan risiko tertinggi, catatan model/data, dan blok tanda tangan. Tombol “Cetak / PDF” memakai `window.print()`.

## 2. Jenis File

- **Server Component** (tidak memakai `searchParams`).
- `dynamic = "force-dynamic"`.

## 3. Dependensi

**Import dari dalam project:**
- [`lib/db.ts`](../../lib/db.md) — `getAllKeluarga`, `getKeluargaSudahDidampingi`, `getPendampingan`.
- [`lib/analytics.ts`](../../lib/analytics.md) — `distribusiPendampingan`, `prevalensiFaktor`, `programPerDesa`, `rekapPerDesa`, `rekapPerRt`.
- [`lib/saw.ts`](../../lib/saw.md) — `computeSaw`.
- [`lib/model.ts`](../../lib/model.md) — `getModelBundle`.
- [`lib/format.ts`](../../lib/format.md) — `nf`, `persen`.
- [`lib/types.ts`](../../lib/types.md) — `belumDidampingi`.
- [`lib/rule.ts`](../../lib/rule.md) — `aturanBkkbn`.
- [`components/ui.tsx`](../../components/ui.md) — `Badge`, `Bar`, `Card`, `PageHeader`, `SectionHeader`.
- [`components/print-button.tsx`](../../components/print-button.md) — tombol cetak.
- [`components/icons.tsx`](../../components/icons.md) — ikon unduh.

**Import dari library luar:** tidak ada (kecuali React/Next bawaan).

## 4. Dipakai Oleh

Route `/laporan`; ditautkan dari sidebar dan dashboard.

## 5. Penjelasan Komponen / Perhitungan

### `LaporanPage()`
- **Data:**
  - `rows`, `logs`, `logSet`.
  - `risiko` 326; `belum` 279.
  - `rekap`, `faktor`, `program`, `rts`, `distribusi`, `saw`, `model`, `anomali`.
- **Total:** `{ total: 949, berisiko: 326, belum: 279, sudah: 47 }`.
- **Ringkasan eksekutif:** narasi dengan angka dinamis dan persentase.
- **Tabel per desa:** total, berisiko, %, belum, % belum, total footer.
- **Prevalensi faktor:** 7 baris.
- **Distribusi pendampingan:** label + count + persen dari 326.
- **Rekomendasi program:** satu baris per desa, faktor dominan + program.
- **Risiko tertinggi:** `rts.slice(0, 15)`.
- **Catatan model:** akurasi C4.5, recall, NB, anomali, log baru.
- **Tanda tangan:** dua kolom, “Mengetahui” dan “Petugas Pendamping”; tahun memakai `new Date().getFullYear()`.

### Print
- Header cetak (`hidden print:block`) berisi judul, mitra, semester.
- `no-print` membungkus `PageHeader` dan tombol.
- `print-full` membungkus halaman; `print:border-0` pada kartu.
- Footer teks sumber data dan privasi.

## 6. Penjelasan Kode Per Blok

**Total dan persentase:**

```ts
const total = {
  total: rows.length,
  berisiko: risiko.length,
  belum: belum.length,
  sudah: risiko.length - belum.length
};
```

“Sudah” dihitung sebagai selisih, sehingga total selalu konsisten meskipun definisi berubah.

**Rekomendasi per desa:**

```ts
const program = programPerDesa(rows);
...
{program.map((p) => (...))}
```

Fungsi agregasi memilih faktor dominan; halaman hanya menampilkan.

**Header cetak:**

```tsx
<div className="hidden print:mb-6 print:block">
  <p ...>Laporan Sistem Pendukung Keputusan</p>
  <h1 ...>Prioritas Pendampingan Keluarga Berisiko Stunting</h1>
  ...
</div>
```

Hanya muncul saat print, sehingga tampilan layar tetap ringkas.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[LaporanPage] --> B[ambil rows/logs/logSet]
  B --> C[filter risiko + belum]
  C --> D[rekap desa/faktor/program/RT/distribusi]
  D --> E[computeSaw + model]
  E --> F[render ringkasan + tabel]
  F --> G[print button / window.print]
```

## 8. Hubungan dengan File Lain

Halaman ini adalah konsumen `analytics.ts` terbesar. `PrintButton` adalah client component kecil; sisanya server. Tautan “Unduh prioritas” menuju `/api/export/prioritas`. Data pendampingan baru dari `actions.ts` memengaruhi angka “sudah/belum” setelah revalidate.

## 9. Tips Modifikasi

- **Menambah bagian:** tambahkan `Card` baru dan panggil fungsi agregasi; jaga urutan cetak.
- **Mengubah jumlah RT:** ubah `slice(0, 15)`.
- **Tanda tangan:** ganti teks jabatan/tahun; saat ini tahun berjalan otomatis.
- **Print:** uji di Chrome dengan “Save as PDF”; pastikan `no-print` pada elemen interaktif baru.
- **Perhatian:** laporan tidak menampilkan nama keluarga, hanya agregat; ini pilihan privasi yang baik.
