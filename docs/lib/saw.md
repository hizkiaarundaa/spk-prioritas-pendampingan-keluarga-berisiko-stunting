# lib/saw.ts

## 1. Ringkasan

File ini mengimplementasikan **Simple Additive Weighting (SAW)** untuk merangking keluarga yang sudah dinyatakan berisiko stunting. Ia mendefinisikan enam kriteria beserta bobot awal, mengubah data keluarga menjadi nilai kriteria, menormalisasi nilai benefit/cost, menghitung skor, mengurutkan peringkat, dan membagi hasil ke kelas prioritas Tinggi/Sedang/Rendah.

## 2. Jenis File

- **Utility / library algoritma** murni TypeScript.
- Tidak memakai `"use client"` atau `"use server"`.
- Dipanggil dari server component, route handler, dan halaman laporan.

## 3. Dependensi

**Import dari dalam project:**
- [`lib/types.ts`](types.md) — tipe `Keluarga` agar nilai kriteria sesuai kolom database.

**Import dari library luar:** tidak ada.

## 4. Dipakai Oleh

- [`app/page.tsx`](../app/page.md) — top 10 prioritas di dashboard.
- [`app/prioritas/page.tsx`](../app/prioritas/page.md) — halaman perangkingan dan detail skor.
- [`app/pendampingan/page.tsx`](../app/pendampingan/page.md) — badge prioritas pada daftar tindak lanjut.
- [`app/laporan/page.tsx`](../app/laporan/page.md) — sebaran kelas prioritas.
- [`app/api/export/prioritas/route.ts`](../app/api/export/prioritas/route.md) — ekspor CSV peringkat.
- [`components/bobot-form.tsx`](../components/bobot-form.md) — tipe `Kriteria` untuk form bobot.

## 5. Penjelasan Fungsi / Komponen

### `DEFAULT_KRITERIA: Kriteria[]`
- **Tujuan:** definisi enam kriteria SAW beserta bobot awal.
- **Isi:**

| Key | Label | Tipe | Bobot |
|---|---|---|---:|
| `faktor` | Jumlah faktor penapisan (0–7) | benefit | 30 |
| `baduta` | Ada anak 0–23 bulan | benefit | 20 |
| `balita` | Ada anak 24–59 bulan | benefit | 15 |
| `hamil` | PUS sedang hamil | benefit | 10 |
| `nonKb` | Bukan peserta KB modern | benefit | 15 |
| `kesejahteraan` | Peringkat kesejahteraan (1–4) | cost | 10 |

- **Catatan:** bobot ini asumsi awal, bukan hasil AHP. Total 100 sehingga normalisasi menghasilkan 0,30 / 0,20 / 0,15 / 0,10 / 0,15 / 0,10.

### `nilaiKriteria(keluarga): Record<string, number>`
- **Tujuan:** mengubah satu baris `Keluarga` menjadi nilai numerik tiap kriteria.
- **Cara kerja:**
  1. Hitung `faktor` dengan menghitung nilai `"V"` pada tujuh variabel penapisan.
  2. `baduta`, `balita`, `hamil`, `nonKb` menjadi `1` jika `"V"`, selain itu `0`.
  3. `kesejahteraan` = `Number(peringkat)` jika 1–4; jika `0`, kosong, atau di luar rentang → `1`.
- **Contoh input:** `{ jamban:"V", bukanKb:"V", peringkat:"2", ... }` → `{ faktor:2, baduta:0, balita:0, hamil:0, nonKb:1, kesejahteraan:2 }`.
- **Catatan:** peringkat `0` sengaja dianggap `1` (paling rentan) agar keluarga yang belum teridentifikasi tidak tersaring ke bawah.

### `computeSaw(keluarga, criteria = DEFAULT_KRITERIA): SawResult`
- **Tujuan:** menghitung normalisasi, skor, peringkat, dan kelas prioritas.
- **Langkah:**
  1. Hitung total bobot. Jika total 0, setiap kriteria mendapat bobot `1/n`.
  2. Normalisasi bobot: `w_j = bobot_j / total_bobot`.
  3. Bangun matriks nilai untuk semua keluarga.
  4. Cari `max` tiap kriteria (minimal 1) dan `min` tiap kriteria.
  5. Untuk setiap keluarga:
     - benefit: `r = x / max`
     - cost: `r = min / x` (jika `x = 0` → `0`)
     - kontribusi: `r × w_j`
     - skor: jumlah kontribusi.
  6. Urutkan skor menurun; jika seri, faktor lebih banyak menang; jika masih seri, `id` lebih kecil menang.
  7. Beri peringkat `1..n` dan kelas prioritas berdasarkan persentil.
- **Return:** `items`, `criteria`, `totalWeight`, `tiers`, `minScore`, `maxScore`.
- **Contoh:** 326 keluarga berisiko → 65 Tinggi, 98 Sedang, 163 Rendah.
- **Edge case:** daftar kosong → `minScore = maxScore = 0`, `tiers` semua 0; tidak error.

### `parseWeights(params): Kriteria[]`
- **Tujuan:** membaca bobot dari query string `w1` … `w6`.
- **Aturan validasi:** `Number.isFinite`, `0 ≤ nilai ≤ 100`. Nilai tidak valid → bobot default kriteria tersebut.
- **Contoh:** `?w1=50&w6=30` → C1 50, C6 30, sisanya default.
- **Catatan:** bobot tidak harus berjumlah 100 karena `computeSaw` menormalisasi ulang.

### `weightsToQuery(criteria): string`
- **Tujuan:** mengubah bobot menjadi query string agar filter/pagination mempertahankan konfigurasi.
- **Contoh:** `w1=30&w2=20&w3=15&w4=10&w5=15&w6=10`.

### Contoh perhitungan manual (3 keluarga)

Misalkan tiga keluarga berisiko dengan nilai kriteria berikut. Karena `computeSaw` menghitung max/min **dari data yang diberikan**, nilai maksimum C1 di contoh ini adalah 3 (bukan 4 seperti pada dataset penuh) dan minimum C6 adalah 1.

| Kriteria | Bobot (w) | A | B | C |
|---|---:|---:|---:|---:|
| C1 Jumlah faktor | 0,30 | 3 | 2 | 1 |
| C2 Baduta | 0,20 | 1 | 0 | 0 |
| C3 Balita | 0,15 | 0 | 0 | 1 |
| C4 Hamil | 0,10 | 0 | 0 | 0 |
| C5 Non-KB | 0,15 | 1 | 1 | 0 |
| C6 Peringkat (cost) | 0,10 | 2 | 1 | 3 |

Normalisasi: C1 `x/3`, C2–C5 `x/1`, C6 `1/x`.

| Kriteria | A | B | C |
|---|---:|---:|---:|
| C1 | 1,000 | 0,667 | 0,333 |
| C2 | 1,000 | 0,000 | 0,000 |
| C3 | 0,000 | 0,000 | 1,000 |
| C4 | 0,000 | 0,000 | 0,000 |
| C5 | 1,000 | 1,000 | 0,000 |
| C6 | 0,500 | 1,000 | 0,333 |
| **Skor V** | **0,700** | **0,450** | **0,283** |

Perhitungan A: `0,30×1 + 0,20×1 + 0,15×0 + 0,10×0 + 0,15×1 + 0,10×0,5 = 0,700`.
Perhitungan B: `0,30×0,667 + 0,15×1 + 0,10×1 = 0,450`.
Perhitungan C: `0,30×0,333 + 0,15×1 + 0,10×0,333 = 0,283`.

Urutan: **A (0,700) → B (0,450) → C (0,283)**. Dengan hanya tiga data, pembagian persentil membuat A masuk Sedang (1/3 = 33,3%), B dan C Rendah; tidak ada yang Tinggi karena ambang 20% belum tercapai. Pada 326 data, 20% teratas menghasilkan 65 keluarga Tinggi.

Contoh nyata: keluarga dengan 2 faktor, tanpa baduta/balita, tidak hamil, non-KB, dan peringkat 1 mendapat `0,30×0,5 + 0,15×1 + 0,10×1 = 0,400`, sama dengan output halaman detail SAW.

## 6. Penjelasan Kode Per Blok

**Normalisasi bobot dan matriks nilai:**

```ts
const totalWeight = criteria.reduce((sum, c) => sum + c.weight, 0);
const weights = criteria.map((c) =>
  totalWeight > 0 ? c.weight / totalWeight : 1 / criteria.length
);
const valueMatrix = keluarga.map((k) => nilaiKriteria(k));
```

Jika pengguna mengosongkan semua bobot, sistem tidak membagi nol; semua kriteria diberi bobot sama.

**Normalisasi benefit vs cost:**

```ts
if (c.type === "benefit") {
  r = maxByKey[c.key] > 0 ? raw / maxByKey[c.key] : 0;
} else {
  r = raw > 0 ? minByKey[c.key] / raw : 0;
}
normalized[c.key] = r;
contributions[c.key] = r * weights[j];
score += r * weights[j];
```

Benefit memakai `x/max` (semakin besar semakin baik). Cost memakai `min/x` (semakin kecil semakin baik). Pada data mitra, peringkat 1 justru memiliki proporsi risiko tertinggi (57,1%) dan rata-rata 1,71 faktor, sehingga `min/x` memberi skor tertinggi kepada peringkat 1. Namun komentar di `DEFAULT_KRITERIA` menulis “1 = paling sejahtera, 4 = paling rentan”. Artinya **definisi resmi peringkat perlu dikonfirmasi**; dokumentasi ini menjelaskan perilaku kode apa adanya, bukan menetapkan makna.

**Pembagian kelas prioritas:**

```ts
const percentile = (index + 1) / Math.max(total, 1);
item.tier = percentile <= 0.2 ? "Tinggi" : percentile <= 0.5 ? "Sedang" : "Rendah";
```

20% teratas = Tinggi, 30% berikutnya = Sedang, sisanya Rendah. Dengan 326 data: 65 / 98 / 163.

**Penanganan seri:**

```ts
items.sort((a, b) => {
  if (Math.abs(b.score - a.score) > 1e-12) return b.score - a.score;
  if (b.values.faktor !== a.values.faktor) return b.values.faktor - a.values.faktor;
  return a.keluarga.id - b.keluarga.id;
});
```

Skor sama dipecah dengan jumlah faktor lebih banyak, lalu `id` agar urutan deterministik.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[computeSaw] --> B[total bobot + normalisasi bobot]
  B --> C[matriks nilai kriteria]
  C --> D[max/min per kriteria]
  D --> E[normalisasi benefit/cost]
  E --> F[kontribusi dan skor]
  F --> G[sort skor]
  G --> H[rank + tier persentil]
  H --> I[SawResult]
```

## 8. Hubungan dengan File Lain

Halaman prioritas memanggil `parseWeights` dari query, lalu `computeSaw(risiko, criteria)`. Halaman dashboard dan pendampingan memanggil `computeSaw` dengan bobot default. Route ekspor prioritas melakukan hal yang sama, lalu menulis CSV. `BobotForm` hanya memakai tipe `Kriteria` dan mengirim bobot sebagai query string; perhitungan tetap terjadi di server.

## 9. Tips Modifikasi

- **Mengubah bobot awal:** ubah `weight` di `DEFAULT_KRITERIA`. Ini memengaruhi dashboard, laporan, dan pendampingan (yang memakai bobot default).
- **Mengubah ambang kelas:** ubah `0.2` dan `0.5` di `computeSaw`. Pastikan total kelas tetap 100%.
- **Menambah kriteria:** tambahkan objek baru dan pastikan `nilaiKriteria` mengembalikan key yang sama; form bobot akan otomatis menampilkan `w7`.
- **Peringatan cost:** implementasi memberi skor tertinggi pada peringkat 1 karena `min/x`. Data mitra menunjukkan peringkat 1 memiliki proporsi risiko tertinggi, tetapi komentar kode menyebut “1 = paling sejahtera”. Jika definisi resmi mitra adalah 1 = paling sejahtera, balik pemetaan peringkat sebelum normalisasi; perubahan ini akan mengubah urutan prioritas secara signifikan. Konfirmasikan definisi resmi sebelum mengubah.
- **Jangan** mengubah `computeSaw` tanpa menjalankan ulang laporan; angka 65/98/163 dan top 10 akan berubah.
