# 02 — Konsep SAW (Simple Additive Weighting)

SAW adalah metode **penjumlahan terbobot**: setiap alternatif (keluarga) diberi skor dari beberapa kriteria, lalu skor totalnya dipakai untuk merangking. Namanya “simple” karena hanya butuh normalisasi dan penjumlahan — tidak ada matriks perbandingan berpasangan seperti AHP.

Di SIPENTING, SAW **tidak menentukan risiko**. Ia hanya dipakai setelah C4.5/aturan menetapkan bahwa sebuah keluarga berisiko. Tujuannya menjawab: *dari 326 keluarga berisiko, siapa yang paling perlu didampingi lebih dulu?*

## 1. Kapan SAW Dipakai

```mermaid
flowchart LR
  A[949 keluarga] --> B{kategori = V?}
  B -- tidak --> C[di luar perangkingan]
  B -- ya --> D[326 keluarga]
  D --> E[SAW: 6 kriteria]
  E --> F[skor + peringkat + kelas]
  F --> G[dashboard, prioritas, pendampingan, laporan, CSV]
```

## 2. Enam Kriteria

| Kode | Key | Kriteria | Tipe | Bobot awal |
|---|---|---|---|---:|
| C1 | `faktor` | Jumlah faktor penapisan terpenuhi (0–4 pada data) | benefit | 30 |
| C2 | `baduta` | Ada anak 0–23 bulan | benefit | 20 |
| C3 | `balita` | Ada anak 24–59 bulan | benefit | 15 |
| C4 | `hamil` | PUS sedang hamil | benefit | 10 |
| C5 | `nonKb` | Bukan peserta KB modern | benefit | 15 |
| C6 | `kesejahteraan` | Peringkat kesejahteraan (1 paling rentan) | cost | 10 |

**Benefit** = semakin besar semakin diprioritaskan. **Cost** = semakin kecil semakin diprioritaskan.

Bobot awal berjumlah 100, tetapi **tidak harus** 100 karena sistem menormalisasi ulang. Bobot ini asumsi awal, bukan hasil AHP; petugas dapat mengubahnya di halaman prioritas.

## 3. Rumus

**Normalisasi bobot:**

```
w_j = W_j / Σ W_k
```

**Normalisasi nilai:**

```
Benefit:  r_ij = x_ij / max_i(x_ij)
Cost:     r_ij = min_i(x_ij) / x_ij
```

**Skor akhir:**

```
V_i = Σ_{j=1}^{n} w_j · r_ij
```

**Kelas prioritas (berbasis persentil peringkat):**

```
persentil_i = (peringkat_i) / N
Tinggi  jika persentil ≤ 0,20
Sedang  jika persentil ≤ 0,50
Rendah  selain itu
```

Dengan N = 326: 65 Tinggi, 98 Sedang, 163 Rendah.

## 4. Pemetaan Rumus → Kode

| Rumus | Lokasi kode | Catatan |
|---|---|---|
| `w_j = W_j / total` | `lib/saw.ts` → `computeSaw` | jika total 0, semua `1/n` |
| `r = x / max` (benefit) | `computeSaw` | `max` dihitung dari data yang diberikan, minimal 1 |
| `r = min / x` (cost) | `computeSaw` | `x = 0` → `r = 0` |
| `V_i = Σ w_j r_ij` | `computeSaw` | disimpan sebagai `score` dan `contributions` |
| urutan skor | `computeSaw` | seri → faktor lebih banyak → `id` lebih kecil |
| persentil | `computeSaw` | `(index + 1) / total` |
| baca bobot query | `parseWeights` | validasi 0–100, fallback default |
| bobot → query | `weightsToQuery` | `w1=..&w6=..` |

## 5. Contoh Hitung Manual (3 Keluarga)

Tiga keluarga berisiko dengan nilai kriteria berikut. Karena `computeSaw` menghitung max/min **dari data yang diberikan**, max C1 = 3 dan min C6 = 1.

| Kriteria | Bobot | A | B | C |
|---|---:|---:|---:|---:|
| C1 faktor | 0,30 | 3 | 2 | 1 |
| C2 baduta | 0,20 | 1 | 0 | 0 |
| C3 balita | 0,15 | 0 | 0 | 1 |
| C4 hamil | 0,10 | 0 | 0 | 0 |
| C5 non-KB | 0,15 | 1 | 1 | 0 |
| C6 peringkat (cost) | 0,10 | 2 | 1 | 3 |

**Normalisasi:**

| Kriteria | A | B | C |
|---|---:|---:|---:|
| C1 `x/3` | 1,000 | 0,667 | 0,333 |
| C2 `x/1` | 1,000 | 0,000 | 0,000 |
| C3 `x/1` | 0,000 | 0,000 | 1,000 |
| C4 `x/1` | 0,000 | 0,000 | 0,000 |
| C5 `x/1` | 1,000 | 1,000 | 0,000 |
| C6 `1/x` | 0,500 | 1,000 | 0,333 |

**Skor:**

```
A = 0,30(1,000) + 0,20(1,000) + 0,15(0) + 0,10(0) + 0,15(1,000) + 0,10(0,500) = 0,700
B = 0,30(0,667) + 0,20(0)     + 0,15(0) + 0,10(0) + 0,15(1,000) + 0,10(1,000) = 0,450
C = 0,30(0,333) + 0,20(0)     + 0,15(1) + 0,10(0) + 0,15(0)     + 0,10(0,333) = 0,283
```

**Urutan:** A → B → C.

**Kelas dengan 3 data:**

| Peringkat | Persentil | Kelas |
|---:|---:|---|
| 1 (A) | 1/3 = 33,3% | Sedang |
| 2 (B) | 2/3 = 66,7% | Rendah |
| 3 (C) | 3/3 = 100% | Rendah |

Tidak ada kelas Tinggi karena ambang 20% belum tercapai. Ini menunjukkan bahwa **jumlah data memengaruhi kelas**, bukan hanya skor. Pada 326 data, 65 keluarga teratas menjadi Tinggi.

## 6. Contoh pada Data Nyata

Dengan bobot awal, tiga skor tertinggi:

| Peringkat | Nama (disamarkan) | Skor |
|---:|---|---:|
| 1 | H*** A G*** | 0,650 |
| 2 | A*** D*** | 0,650 |
| 3 | G*** L*** | 0,625 |

Skor maksimum teoretis adalah 1,000 (semua kriteria benefit maksimal dan peringkat cost minimum). Skor nyata lebih rendah karena tidak ada keluarga yang unggul di semua kriteria.

Keluarga dengan **2 faktor, non-KB, peringkat 1**, tanpa baduta/balita/hamil menghasilkan:

```
0,30 × (2/4) + 0,15 × 1 + 0,10 × 1 = 0,150 + 0,150 + 0,100 = 0,400
```

Angka ini sama dengan yang ditampilkan di panel detail halaman prioritas.

## 7. Mengapa Normalisasi Penting

Kriteria punya skala berbeda: faktor 0–4, baduta 0/1, peringkat 1–4. Tanpa normalisasi, C1 akan mendominasi hanya karena angkanya lebih besar. Setelah normalisasi, semua nilai berada di 0–1, sehingga bobot benar-benar menentukan kontribusi.

**Efek `max` dari data:** karena `max` dihitung dari himpunan yang sedang dirangking, skor bisa berubah jika filter mengubah himpunan. Namun halaman prioritas selalu memanggil `computeSaw` dengan **seluruh 326** keluarga berisiko, lalu memfilter hasilnya — jadi skor tidak berubah saat filter tier/desa diterapkan.

## 8. Keterbatasan dan Hal yang Perlu Dikonfirmasi

1. **Bobot subjektif.** 30/20/15/10/15/10 adalah asumsi awal. Untuk tugas akademik, bobot sebaiknya dijustifikasi (mis. wawancara mitra atau AHP), bukan hanya “masuk akal”.
2. **Arah peringkat kesejahteraan.** Implementasi `min/x` memberi skor tertinggi pada peringkat `1`. Data mitra menunjukkan peringkat 1 punya tingkat risiko 57,1% dan rata-rata 1,71 faktor, tertinggi di antara semua peringkat, tetapi jumlahnya hanya 21 keluarga sehingga bisa kebetulan. Komentar di `DEFAULT_KRITERIA` justru menulis “1 = paling sejahtera”. **Konfirmasikan definisi resmi** sebelum presentasi; jika 1 = paling sejahtera, urutan prioritas perlu dibalik.
3. **Tidak ada interaksi kriteria.** SAW menganggap kriteria independen; padahal sanitasi dan air bisa berkorelasi.
4. **Kelas berbasis persentil.** Dua keluarga dengan skor hampir sama bisa masuk kelas berbeda jika berada di batas 20%/50%. Ini konsekuensi desain, bukan bug.
5. **Bukan pengganti judgment.** Skor membantu memilih, tetapi kondisi lapangan (mis. ibu hamil dengan komplikasi) bisa lebih mendesak.

## 9. Cara Memodifikasi dengan Aman

- **Bobot:** ubah `DEFAULT_KRITERIA` di [`lib/saw.ts`](lib/saw.md) atau lewat UI. Ingat dashboard/laporan memakai bobot default.
- **Ambang kelas:** ubah `0.2` dan `0.5` di `computeSaw`; pastikan total tetap 100%.
- **Kriteria baru:** tambahkan di `DEFAULT_KRITERIA` **dan** `nilaiKriteria`; form bobot otomatis menambah slider.
- **Uji ulang:** setelah perubahan, cek jumlah tier (65/98/163), top 10, dan CSV. Jalankan `npm run build`.
