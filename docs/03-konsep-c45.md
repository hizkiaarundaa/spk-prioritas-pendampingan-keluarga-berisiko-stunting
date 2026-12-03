# 03 — Konsep C4.5

C4.5 adalah algoritma **pohon keputusan** yang membangun model klasifikasi secara rekursif. Pada setiap node, ia memilih atribut yang paling “memisahkan” kelas berdasarkan **gain ratio** — rasio antara information gain dan split information. C4.5 adalah penyempurnaan ID3 yang cenderung memilih atribut dengan banyak nilai.

Di SIPENTING, C4.5 menjawab: *apakah keluarga ini berisiko stunting?* Model dilatih dari 949 baris data mitra dengan target `kategori` (`V` = berisiko, `X` = tidak).

## 1. Bentuk Pohon

```mermaid
flowchart TD
  A[jamban] -->|V| B[Berisiko n=258]
  A -->|X| C[bukanKb]
  C -->|V| D[...]
  C -->|X| E[...]
```

Node split menyimpan fitur, gain, gain ratio, split info, jumlah sampel, dan cabang. Node daun menyimpan label, `n`, dan hitungan kelas.

## 2. Rumus Inti

**Entropy** (ketidakmurnian) untuk dua kelas:

```
H(S) = -Σ p_i · log2(p_i)
```

dengan `p_i` proporsi kelas `i`. Jika semua baris satu kelas, `H = 0`.

**Information gain** setelah memecah pada atribut `A`:

```
Gain(S, A) = H(S) - Σ_v (|S_v| / |S|) · H(S_v)
```

**Split information** (hukuman untuk atribut dengan banyak cabang):

```
SplitInfo(S, A) = -Σ_v (|S_v| / |S|) · log2(|S_v| / |S|)
```

**Gain ratio** (kriteria pemilihan C4.5):

```
GainRatio(S, A) = Gain(S, A) / SplitInfo(S, A)
```

Atribut dengan gain ratio tertinggi dipilih. Jika seri, gain absolut lebih besar menang.

## 3. Kriteria Berhenti

`buildTree` berhenti dan membuat daun jika salah satu benar:

1. Tidak ada baris (`rows.length === 0`) → daun `"X"` dengan `n = 0`.
2. Hanya satu kelas (murni).
3. Kedalaman mencapai `maxDepth` (default di `lib/model.ts`: **5**).
4. Jumlah baris < `minSamples` (default **5**).
5. Tidak ada fitur tersisa.
6. Tidak ada split dengan gain > 0.

Tidak ada **post-pruning**. Yang membatasi kompleksitas adalah `maxDepth` dan `minSamples` (pre-pruning).

## 4. Prediksi dan Aturan

**Prediksi** (`predictTree`): mulai dari akar, ambil nilai fitur, cari cabang yang cocok. Jika tidak ada cabang (nilai baru), kembalikan mayoritas node saat ini sebagai fallback. Keyakinan = `counts[label] / n`.

**Aturan** (`treeToRules`): DFS dari akar sambil mengumpulkan kondisi `{feature, value}`. Setiap daun menjadi satu aturan IF–THEN dengan `support = n` dan `confidence = counts[label]/n`. Contoh:

```
JIKA jamban = Ya MAKA berisiko
  support 258, keyakinan 100%
```

## 5. Metrik Evaluasi

Dari confusion matrix dengan `V` sebagai positif:

```
Accuracy  = (TP + TN) / N
Precision = TP / (TP + FP)
Recall    = TP / (TP + FN)
F1        = 2 · P · R / (P + R)
Macro F1  = rata-rata F1 kelas V dan X
```

**Validasi silang 5-fold stratifikasi:** data dibagi 5 lipatan dengan proporsi kelas dijaga; setiap lipatan menjadi data uji sekali. Metrik akhir dihitung dari akumulasi confusion seluruh lipatan, bukan rata-rata akurasi fold. Seed tetap `42` agar reprodusibel.

## 6. Pemetaan Rumus → Kode

| Rumus / langkah | Fungsi di `lib/c45.ts` |
|---|---|
| hitung kelas | `countLabels` |
| `H(S)` | `entropy` |
| mayoritas | `majority` |
| `Gain`, `SplitInfo`, `GainRatio` | `bestSplit` |
| rekursi + stopping | `buildTree` |
| prediksi + fallback | `predictTree` |
| aturan IF–THEN | `treeToRules` |
| shuffle deterministik | `createRng`, `shuffled` |
| lipatan stratifikasi | `stratifiedFolds` |
| accuracy/precision/recall/F1 | `metricsFromConfusion` |
| evaluasi 5-fold | `crossValidateC45` |

## 7. Contoh Hitung Manual (5 Baris)

Data mainan dengan dua fitur dan target:

| # | jamban | bukanKb | kategori |
|---|---|---|---|
| 1 | V | X | V |
| 2 | V | V | V |
| 3 | X | V | V |
| 4 | X | X | X |
| 5 | X | V | X |

**Entropy parent:** `V = 3`, `X = 2`, `N = 5`.

```
H(S) = -(3/5)log2(3/5) - (2/5)log2(2/5)
     = 0,9710
```

**Split pada `jamban`:**

| Cabang | n | V | X | H |
|---|---:|---:|---:|---:|
| V | 2 | 2 | 0 | 0,0000 |
| X | 3 | 1 | 2 | 0,9183 |

```
Gain      = 0,9710 - (2/5×0 + 3/5×0,9183) = 0,4200
SplitInfo = -(2/5)log2(2/5) - (3/5)log2(3/5) = 0,9710
Ratio     = 0,4200 / 0,9710 = 0,4325
```

**Split pada `bukanKb`:**

| Cabang | n | V | X | H |
|---|---:|---:|---:|---:|
| X | 2 | 1 | 1 | 1,0000 |
| V | 3 | 2 | 1 | 0,9183 |

```
Gain      = 0,9710 - (2/5×1 + 3/5×0,9183) = 0,0200
SplitInfo = 0,9710
Ratio     = 0,0200 / 0,9710 = 0,0206
```

**Keputusan:** `jamban` menang (0,4325 > 0,0206), menjadi akar.

**Pohon dengan `maxDepth=5`, `minSamples=5`:**

- Akar punya 5 baris → boleh split.
- Cabang `jamban=V` hanya 2 baris (< 5) → daun mayoritas **V**.
- Cabang `jamban=X` hanya 3 baris (< 5) → daun mayoritas **X** (V=1, X=2).

```mermaid
flowchart TD
  A[jamban<br/>gain ratio 0,433] -->|V| B[V / Berisiko<br/>n=2]
  A -->|X| C[X / Tidak berisiko<br/>n=3]
```

**Evaluasi pada data latih yang sama:**

| Aktual \ Prediksi | V | X |
|---|---:|---:|
| V | 2 (TP) | 1 (FN) |
| X | 0 (FP) | 2 (TN) |

```
Accuracy  = 4/5 = 80,00%
Precision = 2/2 = 100,00%
Recall    = 2/3 = 66,67%
F1        = 2×1×0,6667 / 1,6667 = 80,00%
```

Angka ini cocok dengan `metricsFromConfusion` untuk confusion `tp=2, fp=0, fn=1, tn=2`. Perhatikan: akurasi rendah karena dataset mainan hanya 5 baris dan `minSamples=5` memaksa pohon berhenti setelah satu split.

## 8. Hasil pada Data Mitra

| Metrik | C4.5 | Naive Bayes |
|---|---:|---:|
| Accuracy | 99,58% | 93,47% |
| Precision | 100,00% | 100,00% |
| Recall | 98,77% | 80,98% |
| F1 | 99,38% | 89,49% |
| Macro F1 | 99,53% | — |

Confusion C4.5: `TP=322, FP=0, FN=4, TN=623` (total 949). Confusion NB: `TP=264, FP=0, FN=62, TN=623`.

**Akar pohon:** `jamban` dengan gain `0,5903`, split info `0,8441`, dan **gain ratio 0,6994**. Cabang `jamban=V` murni berisiko (258 baris); cabang `jamban=X` masih perlu dipecah.

**Aturan utama** yang diekstrak antara lain:

- `jamban=V` → berisiko, support 258, confidence 100%.
- `jamban=X ∧ bukanKb=V ∧ (tua=V ∨ banyak=V)` → berisiko.

Pohon “menemukan kembali” aturan BKKBN di [`lib/rule.ts`](lib/rule.md), dengan 4 pengecualian (anomali label).

## 9. Mengapa Akurasinya Sangat Tinggi?

Label mitra pada dasarnya **diturunkan dari aturan penipisan yang sama** yang dipelajari model. Karena itu C4.5 hanya perlu mempelajari kembali aturan tersebut; akurasi tinggi adalah bukti **konsistensi aturan**, bukan bukti kemampuan prediksi masa depan.

Hal ini perlu disampaikan jujur dalam laporan:

- Kekuatan: model interpretable, aturan dapat diaudit, dan 4 anomali menonjol sebagai kandidat kesalahan input/override.
- Keterbatasan: belum ada uji pada data tahun berikutnya; performa di lapangan bisa lebih rendah.
- Baseline NB menunjukkan bahwa data memang “mudah” dipisahkan; selisih C4.5 vs NB terutama pada recall (98,77% vs 80,98%).

## 10. Keterbatasan dan Tips Modifikasi

- **Hanya kategorikal.** Tidak ada threshold numerik. Untuk fitur kontinu, perlu split biner baru.
- **Tanpa pruning.** Pohon bisa dalam; batasi dengan `maxDepth`/`minSamples` di [`lib/model.ts`](lib/model.md).
- **Cache.** Model dibangun sekali per proses; perubahan data keluarga baru terlihat setelah restart.
- **Mengubah kriteria split:** ubah `bestSplit`. Jika memakai gain murni, hapus pembagian `splitInfo`; hasil pohon dan akurasi akan berubah.
- **Menambah fitur:** tambahkan ke `FITUR_MODEL` di [`lib/types.ts`](lib/types.md); training otomatis memakai.
- **Uji ulang:** setelah perubahan, cek akurasi, confusion, jumlah aturan, dan 4 anomali. Jalankan `npm run build`.
