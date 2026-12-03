# 05 — Glosarium

Istilah diurutkan alfabetis. Setiap entri menjelaskan arti umum dan **relevansinya di SIPENTING**.

## A

**Accuracy (akurasi)**
Proporsi prediksi benar dari seluruh data: `(TP+TN)/N`. C4.5 SIPENTING mencapai 99,58% pada validasi silang 5-fold.

**Anomali**
Baris yang label mitranya berbeda dari `aturanBkkbn`. SIPENTING menemukan 4 dari 949; kemungkinan override manual atau kesalahan input.

**App Router**
Sistem routing Next.js 13+ berbasis folder `app/`. File `page.tsx` menjadi route, `layout.tsx` membungkus halaman, `route.ts` menjadi API.

## B

**Baduta**
Bayi di bawah dua tahun (0–23 bulan). Menjadi kriteria SAW C2 dengan bobot 20.

**Balita**
Anak 24–59 bulan. Menjadi kriteria SAW C3 dengan bobot 15.

**Benefit (kriteria)**
Kriteria yang semakin besar semakin diprioritaskan; normalisasi `x/max`. Lima dari enam kriteria SAW adalah benefit.

**BKKBN**
Badan Kependudukan dan Keluarga Berencana Nasional. Aturan penapisan stunting yang dipakai mitra berasal dari sini dan diimplementasikan di `lib/rule.ts`.

**BOM (Byte Order Mark)**
Karakter tak terlihat `\uFEFF` di awal file. Ditambahkan `lib/csv.ts` agar Excel membaca UTF-8 dengan benar.

## C

**C4.5**
Algoritma pohon keputusan yang memilih split berdasarkan gain ratio. Di SIPENTING, C4.5 mengklasifikasikan risiko stunting dan menghasilkan aturan IF–THEN.

**Cache (model)**
`lib/model.ts` menyimpan hasil training di variabel modul. Model dibangun sekali per proses; perubahan data keluarga baru terlihat setelah restart.

**Client Component**
Komponen React dengan directive `"use client"` yang berjalan di browser (setelah hydration). Contoh: `bobot-form`, `screening-form`, `nav`.

**Confusion matrix**
Tabel 2×2 berisi TP, FP, FN, TN. C4.5 SIPENTING: `TP=322, FP=0, FN=4, TN=623`.

**Cost (kriteria)**
Kriteria yang semakin kecil semakin diprioritaskan; normalisasi `min/x`. Hanya `kesejahteraan` yang cost.

**Cross-validation (CV)**
Evaluasi dengan membagi data menjadi beberapa lipatan; setiap lipatan menjadi data uji sekali. SIPENTING memakai 5-fold stratifikasi, seed 42.

**CSV**
Comma-Separated Values. Dipakai untuk ekspor data dan peringkat; di-escape sesuai RFC 4180.

## D

**DataRow**
Tipe `Record<string, string>` berisi 10 fitur + target, dipakai algoritma agar tidak terikat tipe `Keluarga`.

**Desa**
Wilayah administratif pada data: Bangunan Wuwuk, Kotabunan, Motongkad, Tutuyan.

**Dusun**
Sub-wilayah di dalam desa. Kunci unik RT adalah `desa|rt|dusun` karena nama RT berulang antar dusun.

**Dynamic rendering**
`export const dynamic = "force-dynamic"` memaksa halaman dirender per request, bukan di-cache saat build. Dipakai semua halaman SIPENTING.

## E

**Entropy**
Ukuran ketidakmurnian: `-Σ p log2 p`. Data 326 `V` + 623 `X` memiliki entropy 0,9281.

**EPPGBM**
Elektronik Pencatatan dan Pelaporan Gizi Balita Terintegrasi. Salah satu kode jenis pendampingan.

**Elsimil**
Elektronik Siap Nikah dan Siap Hamil. Salah satu kode pendampingan.

## F

**F1-score**
Rata-rata harmonik precision dan recall: `2PR/(P+R)`. C4.5: 99,38%.

**Fallback**
Nilai cadangan saat data tidak tersedia. Contoh: `predictTree` memakai mayoritas node jika cabang tidak cocok; `peringkat` `0` dianggap `1` oleh SAW.

**Feature importance**
Kontribusi fitur dihitung dari `n × gainRatio` setiap node split, lalu dinormalisasi. Ditampilkan di halaman klasifikasi.

## G

**Gain (information gain)**
Selisih entropy sebelum dan sesudah split: `H(S) - Σ (|S_v|/|S|) H(S_v)`.

**Gain ratio**
`Gain / SplitInfo`. Kriteria pemilihan split C4.5; akar pohon SIPENTING memilih `jamban` dengan 0,6994.

## H

**Hydration**
Proses React “mengaktifkan” HTML server agar interaktif di browser. Client component mengalami hydration; server component tidak.

## K

**KB modern**
Metode kontrasepsi modern (IUD, implan, suntik, pil, kondom, MOW/MOP). `bukanKb = V` berarti belum memakai.

**KIE**
Komunikasi, Informasi, dan Edukasi. Salah satu jenis pendampingan.

**KKI**
Nomor Kartu Keluarga Indonesia (16 digit). Disamarkan oleh `maskKKI` secara default.

**KRS**
Keluarga Risiko Stunting. Dataset awal berisi 949 baris KRS.

**Kriteria**
Dimensi penilaian SAW. SIPENTING memakai enam: faktor, baduta, balita, hamil, non-KB, kesejahteraan.

## L

**Laplace smoothing**
Penambahan 1 pada pembilang dan 2 pada penyebut probabilitas Naive Bayes agar tidak ada `log(0)`.

**Layout**
`app/layout.tsx` membungkus semua halaman dengan HTML, sidebar, header, dan footer.

## M

**Macro F1**
Rata-rata F1 tiap kelas tanpa mempertimbangkan jumlah data. C4.5: 99,53%.

**Masking**
Penyamaran identitas: `DEDY REWUR` → `D*** R***`, KKI → `711005••••••008`.

**maxDepth**
Batas kedalaman pohon. Di `lib/model.ts` diset 5.

**minSamples**
Jumlah minimal baris untuk melakukan split. Di `lib/model.ts` diset 5; node dengan < 5 baris menjadi daun.

## N

**Naive Bayes**
Klasifikasi probabilistik yang menganggap fitur independen. Dipakai sebagai pembanding; akurasi 93,47%.

**Normalisasi**
Mengubah nilai kriteria ke 0–1 agar skala berbeda bisa dibandingkan. SAW memakai `x/max` (benefit) dan `min/x` (cost).

## P

**Pendampingan**
Tindak lanjut kunjungan ke keluarga. Disimpan di tabel `pendampingan`; kode 1–8 dipetakan ke nama program.

**Persistence (cache)**
Lihat **Cache (model)**.

**Pohon keputusan**
Struktur node split dan daun. Dibangun `buildTree`, diprediksi `predictTree`, diubah menjadi aturan `treeToRules`.

**Precision**
`TP/(TP+FP)`. C4.5: 100% (tidak ada false positive).

**PUS**
Pasangan Usia Subur. Menjadi field data, tetapi **tidak** termasuk 10 fitur model.

**PUS hamil**
PUS yang sedang hamil; kriteria SAW C4 dan fitur model `pusHamil`.

## R

**Recall**
`TP/(TP+FN)`. C4.5: 98,77%; NB: 80,98%.

**Route Handler**
Fungsi `GET`/`POST` di `app/api/**/route.ts` yang mengembalikan `Response`. Dipakai untuk ekspor CSV.

**RT**
Rukun Tetangga. Data memiliki 40 kombinasi RT/dusun.

## S

**SAW**
Simple Additive Weighting. Metode penjumlahan terbobot untuk merangking 326 keluarga berisiko.

**Seed**
Data awal `data/seed.json` yang dimasukkan ke SQLite saat database kosong.

**Server Action**
Fungsi `"use server"` yang dipanggil dari form client dan dieksekusi di server. Contoh: `prediksiAction`, `simpanPendampingan`.

**Server Component**
Komponen default App Router yang dirender di server; boleh mengakses database dan tidak mengirim JS ke browser.

**Singleton**
Satu instance database per proses, disimpan di `globalThis.__sipentingDb` agar hot reload tidak membuka koneksi baru.

**Split information**
`-Σ (|S_v|/|S|) log2(|S_v|/|S|)`. Penyebut pada gain ratio; menghukum atribut dengan banyak cabang.

**Stunting**
Kondisi gagal tumbuh pada anak akibat kekurangan gizi kronis dan infeksi berulang. Fokus aplikasi.

**Stratified folds**
Pembagian data ke `k` lipatan dengan proporsi kelas dijaga. Mencegah satu lipatan kehabisan kelas `V`.

## T

**Tier**
Kelas prioritas SAW: Tinggi (20% teratas), Sedang (30% berikutnya), Rendah (sisanya).

**TP / FP / FN / TN**
True Positive, False Positive, False Negative, True Negative. `V` adalah kelas positif.

**TreeView**
Komponen rekursif yang merender pohon keputusan di halaman klasifikasi.

## W

**WAL**
Write-Ahead Logging mode SQLite. Memungkinkan baca dan tulis bersamaan; menghasilkan file `-wal` dan `-shm` yang diabaikan Git.

## Simbol dan Singkatan Lain

| Simbol | Arti |
|---|---|
| `V` | “Ya” / terpenuhi / berisiko (tergantung konteks kolom) |
| `X` | “Tidak” / tidak terpenuhi / tidak berisiko |
| `-` | Tidak relevan/kosong (jarang dipakai) |
| `w_j` | Bobot ternormalisasi kriteria ke-j |
| `r_ij` | Nilai ternormalisasi alternatif i pada kriteria j |
| `V_i` | Skor akhir alternatif i (SAW) |
| `H(S)` | Entropy himpunan S |
| `N` | Jumlah data (949 atau 326 tergantung konteks) |
| `n` | Jumlah sampel pada node/pohon |
