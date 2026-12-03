# lib/model.ts

## 1. Ringkasan

“Otak” pelatihan model. File ini mengambil seluruh keluarga dari database, mengubahnya menjadi `DataRow`, melatih pohon C4.5, mengevaluasi C4.5 dan Naive Bayes dengan 5-fold CV, mengekstrak aturan, menghitung kontribusi fitur, dan mendeteksi label yang tidak sesuai aturan BKKBN. Hasilnya dibungkus dalam `ModelBundle` dan di-cache selama proses berjalan.

## 2. Jenis File

- **Server-only orchestration module**.
- Tidak memakai directive; diimpor oleh server component, server action, dan route handler.

## 3. Dependensi

**Import dari dalam project:**
- [`lib/db.ts`](db.md) — `getAllKeluarga`.
- [`lib/c45.ts`](c45.md) — `buildTree`, `crossValidateC45`, `treeToRules`, tipe `DataRow`/`Metrics`/`Rule`/`TreeNode`.
- [`lib/naivebayes.ts`](naivebayes.md) — `crossValidateNaiveBayes`, `trainNaiveBayes`, `NBModel`.
- [`lib/types.ts`](types.md) — `FITUR_MODEL`, `Keluarga`.
- [`lib/rule.ts`](rule.md) — `aturanBkkbn`.

**Import dari library luar:** tidak ada.

## 4. Dipakai Oleh

[`app/page.tsx`](../app/page.md), [`app/data/page.tsx`](../app/data/page.md), [`app/klasifikasi/page.tsx`](../app/klasifikasi/page.md), [`app/laporan/page.tsx`](../app/laporan/page.md), [`app/actions.ts`](../app/actions.md), [`app/api/export/data/route.ts`](../app/api/export/data/route.md), dan [`components/tree-view.tsx`](../components/tree-view.md) (untuk `featureLabel`).

## 5. Penjelasan Fungsi / Komponen

### `FITUR_KEYS`, `FITUR_LABEL`, `featureLabel(key)`
- **Tujuan:** daftar 10 key fitur dan label manusiawinya.
- **Contoh:** `featureLabel("bukanKb")` → `"Bukan peserta KB modern"`.
- **Catatan:** fallback ke key asli jika tidak dikenal.

### `toDataRow(k): DataRow`
- **Tujuan:** mengubah `Keluarga` menjadi objek string untuk algoritma.
- **Cara kerja:** mulai dengan `{ kategori: k.kategori }`, lalu untuk setiap fitur ambil `String(k[key] ?? "")`.
- **Catatan:** hanya 10 fitur + target; kolom identitas tidak masuk model.

### `FeatureImportance`
- **Tujuan:** menyimpan kontribusi fitur: `key`, `label`, `score` (0–1), `splits`.
- **Cara hitung:** jumlah `n × gainRatio` untuk setiap node split, lalu dibagi total skor semua fitur.

### `hitungImportance(tree): FeatureImportance[]`
- **Tujuan:** mengukur seberapa sering dan seberapa kuat sebuah fitur memisah data.
- **Catatan:** bukan impurity importance; bobotnya dipengaruhi jumlah sampel node.

### `ModelBundle`
- **Isi:** `tree`, `rules`, `nb`, `metricsC45`, `metricsNB`, `importance`, `jumlahKeluarga`, `anomali`, `rulesUtama`.
- **`rulesUtama`:** aturan berlabel `"V"`, diurutkan support, diambil 8 teratas untuk halaman klasifikasi.

### `getModelBundle(): ModelBundle`
- **Tujuan:** membangun dan meng-cache seluruh hasil training.
- **Langkah:**
  1. Ambil semua keluarga.
  2. `rows = keluarga.map(toDataRow)`.
  3. Latih pohon dengan `maxDepth: 5`, `minSamples: 5`.
  4. Evaluasi C4.5 dan NB dengan 5-fold, seed 42.
  5. Latih NB final pada seluruh data.
  6. Ekstrak aturan.
  7. Cari anomali: `(kategori === "V") !== aturanBkkbn(k)`.
  8. Simpan ke `cached`.
- **Return:** bundle yang sama untuk semua pemanggil sampai proses restart.
- **Catatan:** cache tidak diinvalidasi saat ada pendampingan baru; model memang tidak memakai data pendampingan, jadi aman. Namun jika data keluarga berubah, server perlu restart.

## 6. Penjelasan Kode Per Blok

**Konversi fitur:**

```ts
export function toDataRow(k: Keluarga): DataRow {
  const row: DataRow = { kategori: k.kategori };
  for (const f of FITUR_MODEL) {
    row[f.key] = String(k[f.key as keyof Keluarga] ?? "");
  }
  return row;
}
```

Hanya fitur model yang masuk; `pus` dan identitas tidak dipakai. Nilai `undefined` menjadi string kosong agar C4.5 tidak error.

**Training dan evaluasi:**

```ts
const options = { maxDepth: 5, minSamples: 5 };
const tree = buildTree(rows, FITUR_KEYS, "kategori", options);
const metricsC45 = crossValidateC45(rows, FITUR_KEYS, "kategori", options, 5, 42);
const metricsNB = crossValidateNaiveBayes(rows, FITUR_KEYS, "kategori", 5, 42);
const nb = trainNaiveBayes(rows, FITUR_KEYS, "kategori");
```

Pohon final dilatih pada seluruh data, sedangkan metrik berasal dari out-of-fold. Ini praktik umum: evaluasi jujur, model produksi memakai semua data.

**Deteksi anomali:**

```ts
const anomali = keluarga.filter((k) => (k.kategori === "V") !== aturanBkkbn(k));
```

Membandingkan label mitra dengan aturan standar; hasil saat ini 4 keluarga.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[getModelBundle] --> B{cache?}
  B -- ya --> Z[return bundle]
  B -- tidak --> C[getAllKeluarga]
  C --> D[toDataRow]
  D --> E[buildTree]
  E --> F[CV C4.5]
  F --> G[CV NB]
  G --> H[train NB final]
  H --> I[treeToRules]
  I --> J[hitung importance]
  J --> K[deteksi anomali]
  K --> L[simpan cache]
  L --> Z
```

## 8. Hubungan dengan File Lain

Halaman klasifikasi menampilkan `metricsC45`, `metricsNB`, `tree`, `rules`, `importance`, dan `anomali`. Dashboard memakai akurasi dan anomali. Halaman data memakai `toDataRow` + `predictTree`. Route CSV memakai `getModelBundle` untuk prediksi. `actions.ts` memakai bundle untuk skrining.

## 9. Tips Modifikasi

- **Mengubah hyperparameter:** ubah `maxDepth`/`minSamples` di `getModelBundle`; semua halaman ikut berubah.
- **Menambah model:** tambahkan field di `ModelBundle` dan latih di fungsi ini.
- **Cache:** jika ingin model diperbarui otomatis setelah data berubah, hapus `cached` atau tambahkan invalidasi. Saat ini restart diperlukan.
- **Perhatian:** `hitungImportance` tidak diekspor; jika ingin dipakai di luar, ekspor fungsinya.
- **Jangan** memanggil `getModelBundle` di client component; ia menyentuh database.
