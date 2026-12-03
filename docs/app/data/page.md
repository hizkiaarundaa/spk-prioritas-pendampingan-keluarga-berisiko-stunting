# app/data/page.tsx

## 1. Ringkasan

Halaman **Data Keluarga** (`/data`) untuk menelusuri 949 baris: pencarian nama/KKI, filter desa/kategori/status, pagination 20 baris, panel detail keluarga, prediksi C4.5 per baris, tombol mode nama asli, dan unduh CSV. Ini halaman dengan interaksi query string paling kompleks.

## 2. Jenis File

- **Server Component async** yang membaca `searchParams` (Promise di Next.js 16).
- `dynamic = "force-dynamic"`.

## 3. Dependensi

**Import dari dalam project:**
- [`lib/db.ts`](../../lib/db.md) — `getAllKeluarga`, `getKeluargaById`, `getKeluargaSudahDidampingi`.
- [`lib/model.ts`](../../lib/model.md) — `getModelBundle`, `toDataRow`, `featureLabel`.
- [`lib/c45.ts`](../../lib/c45.md) — `predictTree`.
- [`lib/rule.ts`](../../lib/rule.md) — `faktorAktif`, `jumlahFaktor`, `programUntukFaktor`.
- [`lib/format.ts`](../../lib/format.md) — `maskKKI`, `maskName`, `nf`, `tanggalIndo`.
- [`lib/types.ts`](../../lib/types.md) — `belumDidampingi`, `pendampinganLabel`, `peringkatLabel`.
- [`components/ui.tsx`](../../components/ui.md) — `Badge`, `Card`, `EmptyState`, `FactorChips`, `KategoriBadge`, `PageHeader`.
- [`components/icons.tsx`](../../components/icons.md) — ikon pencarian, perisai, peringatan.

**Import dari library luar:** `next/link`.

## 4. Dipakai Oleh

Route `/data`; ditautkan dari sidebar, dashboard, dan tombol “Buka data keluarga”.

## 5. Penjelasan Komponen / Perhitungan

### `one(value)`
- **Tujuan:** mengambil nilai pertama jika `searchParams` berupa array.
- **Contoh:** `["Tutuyan","Kotabunan"]` → `"Tutuyan"`.

### `DataPage({ searchParams })`
- **Parameter query:**
  - `desa`, `kategori` (`V`/`X`), `q` (pencarian), `page`, `detail` (id), `belum=1`, `real=1`.
- **Langkah:**
  1. `await searchParams`.
  2. Ambil semua keluarga, `logSet`, dan model.
  3. Filter berurutan: desa → kategori → belum → pencarian.
  4. Hitung `totalPages`, clamp `safePage`, slice 20 baris.
  5. Jika `detail` valid, ambil satu keluarga untuk panel detail.
  6. Render header, form filter, detail (jika ada), tabel, pagination, catatan privasi.
- **Pencarian:** menggabungkan `kepala`, `istri`, `kki`, `rt`, `dusun` menjadi lowercase; mencocokkan substring.
- **Filter belum:** hanya `kategori === "V"` **dan** `belumDidampingi` **dan** tidak ada di `logSet`.

### `hrefWith(overrides)`
- **Tujuan:** membangun URL `/data?...` sambil mempertahankan filter aktif.
- **Base:** `desa`, `kategori`, `q`, `belum`, `real`.
- **Catatan:** `page` tidak masuk base; override `page` ditambahkan saat pagination. Klik “Detail” menghapus `detail` saat menutup.

### Panel detail
- **Isi:** nama/KKI (asli atau samaran), kategori, faktor aktif, rekomendasi program, data sasaran, status pendampingan, prediksi C4.5 + confidence + jalur.
- **Prediksi:** `predictTree(model.tree, toDataRow(detail))`; jalur ditampilkan sebagai `fitur = Ya/Tidak`.
- **Aksi:** tautan “Catat pendampingan” hanya jika `kategori === "V"`.

### Tabel utama
- **Kolom:** keluarga + KK, wilayah, sasaran (baduta/balita/hamil), faktor + jumlah + prediksi, kategori, pendampingan, aksi detail.
- **Catatan:** prediksi dihitung untuk setiap baris yang ditampilkan (20 baris), bukan seluruh 949.

### Pagination
- Menampilkan “Menampilkan x–y dari N”; tombol Sebelumnya/Berikutnya memakai `hrefWith({ page })`.

## 6. Penjelasan Kode Per Blok

**Filter berantai:**

```ts
const filtered = all.filter((row) => {
  if (desa && row.desa !== desa) return false;
  if (kategori && row.kategori !== kategori) return false;
  if (belum && !(row.kategori === "V" && belumDidampingi(row.pendampingan) && !logSet.has(row.id))) return false;
  if (q) {
    const haystack = `${row.kepala} ${row.istri} ${row.kki} ${row.rt} ${row.dusun}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  return true;
});
```

Setiap kondisi mengembalikan `false` lebih awal; hasil akhir adalah irisan semua filter. Pencarian tidak memakai database, sehingga seluruh 949 baris difilter di memori.

**Clamp halaman:**

```ts
const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
const safePage = Math.min(page, totalPages);
const start = (safePage - 1) * PER_PAGE;
```

Jika pengguna membuka `?page=999`, halaman jatuh ke halaman terakhir, bukan kosong.

**Detail:**

```ts
const detail = Number.isFinite(detailId) && detailId > 0 ? getKeluargaById(detailId) : null;
```

`Number("abc")` → `NaN`; guard mencegah query dengan id invalid.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[DataPage] --> B[await searchParams]
  B --> C[getAllKeluarga + logSet + model]
  C --> D[filter desa/kategori/belum/q]
  D --> E[totalPages + slice 20]
  E --> F{detail valid?}
  F -- ya --> G[getKeluargaById + prediksi]
  F -- tidak --> H[tanpa panel detail]
  G --> I[render tabel + detail]
  H --> I
  I --> J[pagination + privasi]
```

## 8. Hubungan dengan File Lain

Halaman memakai database untuk data, model untuk prediksi, rule untuk faktor/rekomendasi, format untuk masking, dan UI untuk tampilan. Tombol CSV menuju `/api/export/data`. Tautan “Catat pendampingan” menuju `/pendampingan?keluarga=id`.

## 9. Tips Modifikasi

- **Mengubah jumlah per halaman:** ubah `PER_PAGE`; pagination menyesuaikan.
- **Menambah filter:** tambahkan query, kondisi filter, dan field di `hrefWith` base agar bertahan saat pindah halaman.
- **Pencarian lebih cepat:** untuk data besar, pindahkan filter ke SQL `LIKE`; saat ini semua baris dimuat.
- **Mode nama asli:** `?real=1` tidak berautentikasi. Jangan dipakai di demo publik.
- **Jangan** menghapus `await searchParams`; di Next.js 16 `searchParams` adalah Promise.
- **Perhatian:** `tanggalIndo` diimpor tetapi tidak dipakai di file ini; aman dihapus jika merapikan.
