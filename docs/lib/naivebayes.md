# lib/naivebayes.ts

## 1. Ringkasan

Implementasi **Naive Bayes Bernoulli** untuk fitur biner (`V` dianggap positif, selain itu negatif). Model ini dipakai sebagai **pembanding C4.5** pada halaman klasifikasi dan skrining, bukan sebagai model utama. Hasilnya menunjukkan C4.5 lebih unggul (99,58% vs 93,47%) pada data mitra.

## 2. Jenis File

- **Utility / library algoritma** TypeScript murni.
- Tidak memakai directive client/server.

## 3. Dependensi

**Import dari dalam project:** [`lib/c45.ts`](c45.md) — tipe `DataRow`, `Confusion`, `Metrics`, fungsi `metricsFromConfusion`, dan `stratifiedFolds`.
**Import dari library luar:** tidak ada.

## 4. Dipakai Oleh

- [`lib/model.ts`](model.md) — melatih model dan evaluasi 5-fold.
- [`app/actions.ts`](../app/actions.md) — prediksi pembanding saat skrining.

## 5. Penjelasan Fungsi / Komponen

### `NBModel`
- **Tujuan:** menyimpan parameter hasil training.
- **Isi:**
  - `labels`: daftar kelas (`["V","X"]`).
  - `logPriors`: log prior tiap kelas.
  - `likelihood[label][feature] = { p1, p0 }`: probabilitas fitur positif/negatif dengan Laplace smoothing.
  - `counts`: jumlah data per kelas.

### `isPositive(value): boolean`
- **Tujuan:** mendefinisikan fitur positif.
- **Aturan:** hanya `"V"` yang dianggap positif; `"X"`, `"-"`, kosong → negatif.

### `trainNaiveBayes(rows, features, target): NBModel`
- **Tujuan:** menghitung prior dan likelihood dari data latih.
- **Langkah:**
  1. Kelompokkan baris per label.
  2. `logPriors[label] = log(jumlah_kelas / total)`.
  3. Untuk setiap fitur, hitung jumlah `"V"` pada kelas tersebut.
  4. Terapkan Laplace: `p1 = (positif + 1) / (n_kelas + 2)`, `p0 = 1 - p1`.
- **Contoh:** kelas `V` punya 326 data dan 258 `jamban=V` → `p1 = (258+1)/(326+2) = 0,7896`.
- **Edge case:** kelas kosong tidak mungkin karena label diambil dari data; jika `rows` kosong, pembagian nol bisa terjadi — pemanggil harus memastikan data tidak kosong.

### `predictNaiveBayes(model, row, positiveLabel = "V")`
- **Tujuan:** memprediksi satu baris.
- **Cara kerja:**
  1. Mulai dari `logPrior[label]`.
  2. Tambahkan `log(p1)` jika fitur `"V"`, atau `log(p0)` jika tidak.
  3. Stabilkan dengan softmax: kurangi skor maksimum sebelum `exp`.
  4. Normalisasi sehingga total probabilitas = 1.
  5. Pilih label dengan probabilitas tertinggi.
- **Return:** `{ label, probability, scores }`; `probability` adalah probabilitas kelas `"V"`.
- **Catatan:** `scores` berisi probabilitas ternormalisasi semua kelas.

### `crossValidateNaiveBayes(rows, features, target, k = 5, seed = 42)`
- **Tujuan:** evaluasi 5-fold dengan lipatan yang sama seperti C4.5.
- **Cara kerja:** untuk setiap fold, latih pada data latih, prediksi fold uji, akumulasikan confusion, simpan akurasi.
- **Hasil pada data mitra:** akurasi 93,47%; `tp=264, fp=0, fn=62, tn=623`; recall 80,98%.
- **Catatan:** memakai `stratifiedFolds` dari `c45.ts`, sehingga perbandingan adil.

## 6. Penjelasan Kode Per Blok

**Laplace smoothing:**

```ts
const p1 = (positive + 1) / (classRows.length + 2);
likelihood[label][feature] = { p1, p0: 1 - p1 };
```

Penambahan 1 pada pembilang dan 2 pada penyebut mencegah probabilitas 0. Tanpa smoothing, satu fitur yang tidak pernah muncul di kelas tertentu akan membuat log(0) = -∞.

**Prediksi log-space + softmax:**

```ts
let score = model.logPriors[label];
for (const [feature, { p1, p0 }] of Object.entries(model.likelihood[label])) {
  score += Math.log(isPositive(row[feature]) ? p1 : p0);
}
...
const e = Math.exp(score - maxScore);
```

Perkalian probabilitas diubah menjadi penjumlahan log agar tidak underflow. Pengurangan `maxScore` menjaga `exp` tetap stabil.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[trainNaiveBayes] --> B[prior per kelas]
  B --> C[likelihood + Laplace]
  C --> D[NBModel]
  D --> E[predictNaiveBayes]
  E --> F[log prior + log likelihood]
  F --> G[softmax]
  G --> H[label + probability]
```

## 8. Hubungan dengan File Lain

`model.ts` memanggil `crossValidateNaiveBayes` dan `trainNaiveBayes`, lalu menyimpan hasilnya di `ModelBundle`. `actions.ts` memanggil `predictNaiveBayes` untuk hasil pembanding pada form skrining. Halaman klasifikasi menampilkan metrik dan confusion matrix NB.

## 9. Tips Modifikasi

- **Ingin Gaussian NB:** perlu implementasi mean/varians untuk fitur numerik; file ini khusus Bernoulli.
- **Mengubah smoothing:** ganti `+1`/`+2` dengan parameter `alpha`; nilai lebih besar membuat distribusi lebih halus.
- **Jangan** mengubah `isPositive` tanpa menyesuaikan C4.5 dan data, karena keduanya memakai konvensi `"V"` yang sama.
- **Catatan:** NB hanya pembanding; menghapusnya akan membuat halaman klasifikasi dan skrining kehilangan sebagian data, tetapi model utama tetap berjalan.
