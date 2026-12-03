# app/api/export/prioritas/route.ts

## 1. Ringkasan

Route handler `GET /api/export/prioritas` yang mengunduh **daftar peringkat SAW** untuk 326 keluarga berisiko. Bobot dapat diteruskan lewat query (`w1`…`w6`), sehingga CSV dapat mencerminkan skenario bobot yang sedang dilihat di halaman prioritas.

## 2. Jenis File

- **Route Handler** App Router.
- Server-only, `dynamic = "force-dynamic"`.

## 3. Dependensi

**Import dari dalam project:**
- [`lib/db.ts`](../../../../lib/db.md) — `getAllKeluarga`.
- [`lib/saw.ts`](../../../../lib/saw.md) — `computeSaw`, `parseWeights`.
- [`lib/rule.ts`](../../../../lib/rule.md) — `faktorAktif`, `programUntukFaktor`.
- [`lib/format.ts`](../../../../lib/format.md) — `maskName`.
- [`lib/types.ts`](../../../../lib/types.md) — `pendampinganLabel`.
- [`lib/csv.ts`](../../../../lib/csv.md) — `toCsv`.

**Import dari library luar:** `next/server` (`NextRequest`).

## 4. Dipakai Oleh

Tombol “Unduh peringkat (CSV)” di [`app/prioritas/page.tsx`](../../../prioritas/page.md) dan “Unduh prioritas” di [`app/laporan/page.tsx`](../../../laporan/page.md).

## 5. Penjelasan Fungsi / Komponen

### `GET(request): Response`
- **Tujuan:** mengekspor hasil SAW.
- **Query:**
  - `w1`…`w6` — bobot kustom (0–100).
  - `real=1` — nama asli.
- **Langkah:**
  1. Ubah `searchParams` menjadi objek.
  2. `parseWeights(params)` → enam kriteria.
  3. Ambil semua keluarga, filter `kategori === "V"` (326).
  4. `computeSaw(rows, criteria)`.
  5. Susun 11 kolom: Peringkat, Kelas, Skor, Kepala, Desa, RT, Dusun, Jumlah Faktor, Faktor Risiko, Pendampingan, Rekomendasi.
  6. Skor `toFixed(4)`; faktor digabung `"; "`; rekomendasi memakai faktor pertama.
  7. Kembalikan CSV `prioritas-saw.csv`.
- **Contoh:** peringkat 1 skor `0.6500`, kelas `Tinggi`.
- **Edge case:** tidak ada keluarga berisiko → CSV hanya header; `computeSaw` mengembalikan `items` kosong.

## 6. Penjelasan Kode Per Blok

**Bobot dari query:**

```ts
const params = Object.fromEntries(request.nextUrl.searchParams.entries())
const criteria = parseWeights(params)
```

`parseWeights` memvalidasi 0–100 dan fallback ke default, sehingga query aneh tidak merusak perhitungan.

**Filter dan hitung:**

```ts
const rows = getAllKeluarga().filter((r) => r.kategori === "V")
const saw = computeSaw(rows, criteria)
```

Hanya 326 keluarga berisiko yang dirangking; keluarga `X` tidak muncul di CSV.

**Rekomendasi:**

```ts
programUntukFaktor(faktor[0]?.key ?? "jamban")
```

Jika keluarga tidak punya faktor (seharusnya tidak terjadi untuk kategori V), fallback ke program jamban.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[GET /api/export/prioritas] --> B[parse bobot]
  B --> C[ambil keluarga V]
  C --> D[computeSaw]
  D --> E[map baris + rekomendasi]
  E --> F[toCsv]
  F --> G[Response attachment]
```

## 8. Hubungan dengan File Lain

Halaman prioritas membangun URL dengan `weightsToQuery(criteria)` + `real=1`, sehingga CSV konsisten dengan tampilan. Halaman laporan memakai URL default (bobot awal). Route memakai `rule.ts` untuk faktor dan rekomendasi.

## 9. Tips Modifikasi

- **Tambah kolom skor per kriteria:** akses `item.contributions` dan tambahkan header/nilai.
- **Filter desa/kelas:** baca query dan filter `saw.items` sebelum map.
- **Keamanan:** sama seperti route data, `real=1` tidak terautentikasi.
- **Jangan** mengubah `toFixed(4)` tanpa menyesuaikan tampilan; CSV dan UI harus konsisten.
