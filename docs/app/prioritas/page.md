# app/prioritas/page.tsx

## 1. Ringkasan

Halaman **Prioritas SAW** (`/prioritas`) untuk merangking 326 keluarga berisiko. Pengguna dapat mengubah enam bobot, melihat detail normalisasi/kontribusi per keluarga, memfilter kelas/desa, dan mengunduh CSV. Ini halaman utama yang menunjukkan transparansi perhitungan SAW.

## 2. Jenis File

- **Server Component async** dengan `searchParams`.
- `dynamic = "force-dynamic"`.

## 3. Dependensi

**Import dari dalam project:**
- [`lib/db.ts`](../../lib/db.md) — `getAllKeluarga`.
- [`lib/saw.ts`](../../lib/saw.md) — `computeSaw`, `parseWeights`, `weightsToQuery`.
- [`lib/format.ts`](../../lib/format.md) — `maskName`, `nf`.
- [`lib/rule.ts`](../../lib/rule.md) — `programUntukFaktor`, `faktorAktif`.
- [`lib/types.ts`](../../lib/types.md) — `peringkatLabel`.
- [`components/ui.tsx`](../../components/ui.md) — `Badge`, `Bar`, `Card`, `EmptyState`, `FactorChips`, `PageHeader`, `PrioritasBadge`, `SectionHeader`, `StatCard`.
- [`components/bobot-form.tsx`](../../components/bobot-form.md) — editor bobot.
- [`components/icons.tsx`](../../components/icons.md) — ikon.

**Import dari library luar:** `next/link`.

## 4. Dipakai Oleh

Route `/prioritas`; ditautkan dari sidebar, dashboard, dan halaman pendampingan.

## 5. Penjelasan Komponen / Perhitungan

### `one(value)`
- Sama seperti halaman data: ambil nilai pertama dari query.

### `PrioritasPage({ searchParams })`
- **Query:** `w1`…`w6`, `page`, `tier` (`Tinggi`/`Sedang`/`Rendah`), `desa`, `detail`, `real`.
- **Langkah:**
  1. `parseWeights(params)` → kriteria aktif.
  2. Ambil semua keluarga, filter `kategori === "V"` → 326.
  3. `computeSaw(risiko, criteria)`.
  4. Filter `saw.items` berdasarkan tier/desa.
  5. Pagination 30 baris.
  6. Cari `detail` di **seluruh** `saw.items` (bukan hanya yang terfilter), sehingga detail tetap muncul meskipun filter berubah.
- **Statistik:** jumlah dirangking 326; prioritas tinggi 65; rentang skor min–max.

### `hrefWith(overrides)`
- **Tujuan:** mempertahankan bobot (`weightsToQuery`), `real`, `tier`, `desa` saat navigasi.
- **Catatan:** `page` tidak disimpan di base; tautan detail menghapus `detail` saat ditutup.

### `BobotForm`
- **Isi:** slider 0–50 dan input angka 0–100 per kriteria; total bobot dan persentase langsung.
- **Aksi:** submit `GET /prioritas` dengan `w1`…`w6`.
- **Catatan:** bobot dinormalisasi di server; total tidak harus 100.

### Detail peringkat
- **Header:** rank, nama, wilayah, badge tier.
- **Tabel:** kriteria, nilai, normalisasi, bobot %, kontribusi 4 desimal, skor akhir.
- **Panel kanan:** faktor aktif, peringkat kesejahteraan, rekomendasi, tautan catat pendampingan.
- **Contoh:** skor 0,400 untuk keluarga dengan 2 faktor + non-KB + peringkat 1.

### Daftar peringkat
- **Filter tier:** Semua / Tinggi (65) / Sedang (98) / Rendah (163).
- **Filter desa:** tautan teks.
- **Tabel:** rank berwarna, nama, wilayah, chip faktor, bar skor, badge, detail.
- **Pagination:** 30 per halaman.

## 6. Penjelasan Kode Per Blok

**Bobot dan perangkingan:**

```ts
const criteria = parseWeights(params);
const rows = getAllKeluarga();
const risiko = rows.filter((r) => r.kategori === "V");
const saw = computeSaw(risiko, criteria);
```

Bobot dari URL langsung dipakai; tidak ada state server. Setiap perubahan bobot adalah request baru.

**Filter tanpa kehilangan detail:**

```ts
const filtered = saw.items.filter((item) => {
  if (tier && item.tier !== tier) return false;
  if (desa && item.keluarga.desa !== desa) return false;
  return true;
});
...
const detail = Number.isFinite(detailId) ? saw.items.find((i) => i.keluarga.id === detailId) : undefined;
```

Detail dicari di `saw.items`, bukan `filtered`, agar panel detail tidak hilang saat pengguna mengganti filter.

**Query yang dipertahankan:**

```ts
const query = weightsToQuery(criteria);
function hrefWith(overrides) {
  const sp = new URLSearchParams(query);
  if (real) sp.set("real", "1");
  if (tier) sp.set("tier", tier);
  if (desa) sp.set("desa", desa);
  ...
}
```

Semua tautan membawa bobot aktif; CSV juga memakai `query` yang sama.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[PrioritasPage] --> B[parseWeights]
  B --> C[ambil keluarga V]
  C --> D[computeSaw]
  D --> E[filter tier/desa]
  E --> F[slice 30]
  D --> G[detail by id]
  B --> H[BobotForm]
  D --> I[statistik + tiers]
  F --> J[render tabel]
  G --> K[render detail]
  H --> L[submit GET]
  I --> J
```

## 8. Hubungan dengan File Lain

Halaman memakai `saw.ts` untuk seluruh perhitungan, `rule.ts` untuk rekomendasi, dan `format.ts` untuk nama. `BobotForm` hanya mengirim query. Tombol CSV menuju `/api/export/prioritas` dengan bobot yang sama. Tautan pendampingan membawa `keluarga=id`.

## 9. Tips Modifikasi

- **Mengubah batas slider:** ubah `max={50}` di `bobot-form.tsx`; validasi server tetap 0–100.
- **Menambah kriteria:** tambahkan di `DEFAULT_KRITERIA` dan `nilaiKriteria`; form otomatis menambah slider.
- **Mengubah tier:** ubah ambang di `computeSaw`.
- **Jangan** mengubah `parseWeights` tanpa memeriksa URL lama; bobot invalid harus fallback, bukan error.
- **Perhatian:** bobot besar dapat mengubah top 10 dan laporan; dokumentasikan skenario yang dipakai saat presentasi.
