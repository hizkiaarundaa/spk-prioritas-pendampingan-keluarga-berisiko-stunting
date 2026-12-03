# app/api/export/data/route.ts

## 1. Ringkasan

Route handler `GET /api/export/data` yang mengunduh **seluruh 949 keluarga** sebagai CSV. Setiap baris memuat identitas (disamarkan secara default), 10 fitur, label mitra, prediksi C4.5, peringkat kesejahteraan, dan status pendampingan.

## 2. Jenis File

- **Route Handler** App Router (`app/api/export/data/route.ts`).
- Server-only; tidak ada React component.
- `export const dynamic = "force-dynamic"` agar tidak di-cache.

## 3. Dependensi

**Import dari dalam project:**
- [`lib/db.ts`](../../../../lib/db.md) — `getAllKeluarga`.
- [`lib/model.ts`](../../../../lib/model.md) — `getModelBundle`, `toDataRow`.
- [`lib/c45.ts`](../../../../lib/c45.md) — `predictTree`.
- [`lib/format.ts`](../../../../lib/format.md) — `maskKKI`, `maskName`.
- [`lib/types.ts`](../../../../lib/types.md) — `pendampinganLabel`, `peringkatLabel`.
- [`lib/csv.ts`](../../../../lib/csv.md) — `toCsv`.

**Import dari library luar:** `next/server` (`NextRequest`).

## 4. Dipakai Oleh

Tombol “Unduh CSV” di [`app/data/page.tsx`](../../../data/page.md). URL: `/api/export/data` atau `/api/export/data?real=1`.

## 5. Penjelasan Fungsi / Komponen

### `GET(request): Response`
- **Tujuan:** menghasilkan CSV data keluarga.
- **Query:** `real=1` → nama dan KKI asli; selain itu disamarkan.
- **Langkah:**
  1. Baca `real` dari `request.nextUrl.searchParams`.
  2. Ambil semua keluarga dan model.
  3. Susun 21 kolom: No, Desa, RT, Dusun, KKI, Kepala, Istri, Baduta, Balita, PUS Hamil, tujuh faktor, Kategori, Prediksi C4.5, Peringkat, Pendampingan.
  4. Untuk setiap baris, pilih nama/KKI asli atau samaran; hitung prediksi dengan `predictTree`.
  5. `toCsv(headers, rows)`.
  6. Kembalikan `Response` dengan `Content-Type: text/csv; charset=utf-8` dan `Content-Disposition: attachment; filename="data-keluarga-krs.csv"`.
- **Contoh:** baris dengan `jamban="V"` → prediksi `V`.
- **Catatan:** urutan baris mengikuti `ORDER BY id` dari database.

## 6. Penjelasan Kode Per Blok

**Mode nama:**

```ts
const real = request.nextUrl.searchParams.get("real") === "1";
...
real ? r.kki : maskKKI(r.kki),
real ? r.kepala : maskName(r.kepala),
real ? r.istri : maskName(r.istri || "-"),
```

Hanya nilai `"1"` yang mengaktifkan nama asli. Parameter lain (mis. `real=true`) tetap disamarkan.

**Prediksi per baris:**

```ts
predictTree(model.tree, toDataRow(r)).label
```

Model dilatih sekali di `getModelBundle`, lalu dipakai untuk semua 949 baris. Ini jauh lebih efisien daripada melatih ulang per baris.

**Header response:**

```ts
headers: {
  "Content-Type": "text/csv; charset=utf-8",
  "Content-Disposition": 'attachment; filename="data-keluarga-krs.csv"',
}
```

`attachment` memicu unduhan, bukan tampilan di browser.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[GET /api/export/data] --> B{real=1?}
  B -- ya --> C[nama + KKI asli]
  B -- tidak --> D[maskName + maskKKI]
  C --> E[getAllKeluarga + model]
  D --> E
  E --> F[predictTree tiap baris]
  F --> G[toCsv]
  G --> H[Response attachment]
```

## 8. Hubungan dengan File Lain

Halaman data menautkan ke route ini. Route memakai database, model, dan formatter. Tidak ada penulisan file; CSV dikirim langsung.

## 9. Tips Modifikasi

- **Menambah kolom:** tambahkan header dan nilai pada mapper; jaga agar jumlah kolom sama.
- **Filter:** baca `desa`/`kategori` dari query dan filter `rows` sebelum map.
- **Keamanan:** `?real=1` tidak terautentikasi. Untuk produksi, lindungi route dengan sesi/peran.
- **Jangan** memanggil `getModelBundle` di dalam loop; latih sekali di luar.
