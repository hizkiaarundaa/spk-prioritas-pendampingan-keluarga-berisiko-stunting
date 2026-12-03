# SIPENTING

**Sistem Informasi Prioritas Pendampingan Keluarga Berisiko Stunting**

Prototipe sistem pendukung keputusan berbasis web untuk Dinas Pengendalian Penduduk dan Keluarga Berencana.
Menggabungkan **Simple Additive Weighting (SAW)** untuk perangkingan prioritas dan **C4.5** untuk klasifikasi risiko
stunting.

---

## 1. Ringkasan

Data yang dipakai adalah Rekapitulasi Keluarga Berisiko Stunting (KRS) Semester 1 Tahun 2025 dari 4 desa di Kecamatan
Kotabunan, Kabupaten Bolaang Mongondow Timur:

| Desa           | Keluarga | Berisiko |     RT |
| -------------- | -------: | -------: | -----: |
| Bangunan Wuwuk |      114 |       12 |     10 |
| Kotabunan      |      265 |       85 |     10 |
| Motongkad      |      130 |       44 |      8 |
| Tutuyan        |      440 |      185 |     12 |
| **Total**      |  **949** |  **326** | **40** |

Sistem menjawab tiga pertanyaan kerja petugas:

1. Keluarga mana yang berisiko? → **C4.5**
2. Siapa yang didampingi lebih dahulu? → **SAW**
3. Apa tindak lanjutnya? → rekomendasi program dan catatan pendampingan

---

## 2. Fitur

- **Dashboard** — KPI keluarga, sebaran risiko per desa, faktor dominan, top 10 prioritas.
- **Data Keluarga** — 949 baris data, filter desa/kategori/status, pencarian, detail keluarga, prediksi C4.5 per baris,
  ekspor CSV.
- **Klasifikasi C4.5** — evaluasi 5-fold CV, confusion matrix, perbandingan Naive Bayes, visualisasi pohon, aturan
  IF–THEN, skrining keluarga baru.
- **Prioritas SAW** — 6 kriteria dengan bobot yang dapat diubah, normalisasi, skor, peringkat, kelas prioritas, rincian
  kontribusi, ekspor CSV.
- **Pendampingan** — daftar kerja keluarga berisiko, form catatan kunjungan, riwayat.
- **Laporan** — rekap per desa/RT, prevalensi faktor, rekomendasi program, ringkasan model, siap cetak/PDF.

---

## 3. Menjalankan aplikasi

### Prasyarat

- **Node.js 22.5+** (disarankan 24/26 LTS). Proyek diuji pada Node 26.
- npm 10+.

### Instalasi

```bash
cd sipenting
npm install
npm run dev
```

Buka <http://localhost:3000>.

### Mode produksi

```bash
npm run build
npm start
```

### Reset data

Basis data SQLite dibuat otomatis pada permintaan pertama dari `data/seed.json`. Untuk mengembalikan ke kondisi awal:

```bash
# hentikan server, lalu
rm -f data/sipenting.db data/sipenting.db-shm data/sipenting.db-wal
```

Jalankan ulang server; data 949 keluarga akan di-seed kembali.

---

## 4. Alur pemakaian (panduan demo)

1. **Dashboard** — tunjukkan 949 keluarga, 326 berisiko, 279 belum didampingi.
2. **Data Keluarga** — filter `Tutuyan` + `Berisiko` + `Belum didampingi`; buka detail satu keluarga.
3. **Klasifikasi C4.5** — tunjukkan akurasi 99,58%, aturan IF–THEN, lalu centang `Jamban tidak layak` + `Baduta` dan
   tekan prediksi.
4. **Prioritas SAW** — buka detail peringkat, ubah bobot (mis. C1=50, C6=30), lihat urutan berubah.
5. **Pendampingan** — pilih satu keluarga, isi jenis pendampingan dan petugas, simpan; counter “belum” berkurang.
6. **Laporan** — cetak/PDF dan unduh CSV prioritas.

---

## 5. Metode

### C4.5

- 10 fitur: 7 variabel penapisan + baduta, balita, PUS hamil.
- Split multi-way, information gain ratio, kedalaman maks. 5, minimal 5 sampel.
- Evaluasi stratified 5-fold cross-validation (seed 42).

Hasil pada data mitra:

| Metrik  |    C4.5 | Naive Bayes |
| ------- | ------: | ----------: |
| Akurasi |  99,58% |      93,47% |
| Presisi | 100,00% |     100,00% |
| Recall  |  98,77% |      80,98% |
| F1      |  99,38% |      89,49% |

Aturan utama yang ditemukan:

```
JIKA jamban tidak layak                       MAKA berisiko
JIKA air minum tidak layak                    MAKA berisiko
JIKA bukan peserta KB modern
     DAN (terlalu tua ATAU terlalu banyak)    MAKA berisiko
```

### SAW

Hanya keluarga berisiko (326) yang dirangking.

| Kriteria                      | Tipe    | Bobot awal |
| ----------------------------- | ------- | ---------: |
| Jumlah faktor penapisan (0–7) | Benefit |         30 |
| Ada baduta 0–23 bulan         | Benefit |         20 |
| Ada balita 24–59 bulan        | Benefit |         15 |
| PUS hamil                     | Benefit |         10 |
| Bukan peserta KB modern       | Benefit |         15 |
| Peringkat kesejahteraan (1–4) | Cost    |         10 |

Normalisasi: benefit `x/max`, cost `min/x`; skor `V = Σ(wj × rij)`. Kelas prioritas: 20% teratas **Tinggi**, 30%
berikutnya **Sedang**, sisanya **Rendah**.

> Peringkat kesejahteraan `0` (belum teridentifikasi) diperlakukan sebagai `1` agar keluarga paling rentan tetap
> diprioritaskan.

---

## 6. Struktur proyek

```
sipenting/
├─ app/
│  ├─ page.tsx                 Dashboard
│  ├─ data/page.tsx            Data keluarga
│  ├─ klasifikasi/page.tsx     Evaluasi C4.5 + skrining
│  ├─ prioritas/page.tsx       Perangkingan SAW
│  ├─ pendampingan/page.tsx    Tindak lanjut
│  ├─ laporan/page.tsx         Laporan
│  ├─ actions.ts               Server actions
│  └─ api/export/…             Ekspor CSV
├─ components/                 UI, nav, form, tree view
├─ lib/
│  ├─ c45.ts                   Implementasi C4.5
│  ├─ naivebayes.ts            Pembanding
│  ├─ saw.ts                   Implementasi SAW
│  ├─ db.ts                    SQLite (node:sqlite)
│  ├─ model.ts                 Training & evaluasi
│  ├─ analytics.ts             Agregasi laporan
│  └─ rule.ts                  Aturan penapisan BKKBN
└─ data/
   ├─ seed.json                949 baris data (anonim untuk demo)
   └─ sipenting.db             Dibuat otomatis
```

---

## 7. Catatan privasi

Data asli mitra berlabel **“DATA RAHASIA – TIDAK UNTUK DISEBARLUASKAN”**. Aplikasi menyamarkan nama dan nomor KK secara
default. Tombol “Tampilkan nama asli” hanya untuk verifikasi internal. Untuk laporan, video, dan demo publik, gunakan
mode anonim dan minta izin mitra.

---

## 8. Keterbatasan

- Label kategori pada data mitra hampir sepenuhnya diturunkan dari variabel penapisan, sehingga akurasi tinggi adalah
  bentuk validasi aturan, bukan prediksi masa depan.
- Bobot SAW masih asumsi awal; perlu divalidasi bersama PKB/puskesmas.
- Data satu semester, satu kecamatan; belum diuji pada wilayah lain.
- Aplikasi belum memiliki autentikasi/role pengguna.
