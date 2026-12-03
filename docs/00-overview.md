# 00 — Gambaran Umum SIPENTING

## 1. Apa itu SIPENTING?

**SIPENTING** (Sistem Informasi Prioritas Pendampingan Stunting) adalah aplikasi web yang membantu petugas KB/pendamping menentukan **keluarga mana yang harus didampingi lebih dulu**. Aplikasi ini menggabungkan dua metode:

1. **C4.5** — pohon keputusan untuk **mengklasifikasikan** apakah sebuah keluarga berisiko stunting.
2. **SAW** (Simple Additive Weighting) — metode pembobotan untuk **merangking** keluarga yang sudah berisiko.

Data yang dipakai adalah 949 keluarga dari empat desa (Tutuyan, Kotabunan, Motongkad, Bangunan Wuwuk) dengan 40 kombinasi RT/dusun. Label risiko berasal dari aturan penapisan BKKBN yang dipakai mitra.

## 2. Masalah yang Diselesaikan

Tanpa sistem, petugas harus membaca ratusan baris KRS (Keluarga Risiko Stunting) dan memutuskan prioritas secara manual. Masalahnya:

- **Volume besar** — 949 keluarga, 326 di antaranya berisiko.
- **Banyak faktor** — sanitasi, air, KB, usia ibu, jarak kelahiran, paritas, dan sasaran (baduta/balita/ibu hamil).
- **Keputusan tidak konsisten** — dua petugas bisa memberi prioritas berbeda untuk data yang sama.
- **Tidak ada jejak** — riwayat kunjungan mudah hilang.

SIPENTING menjawab dengan alur: **data → klasifikasi → perangkingan → pendampingan → laporan**.

## 3. Peran Masing-Masing Metode

| Metode | Pertanyaan yang dijawab | Output | Halaman |
|---|---|---|---|
| **C4.5** | “Apakah keluarga ini berisiko?” | Label `V`/`X`, keyakinan, jalur keputusan, aturan IF–THEN | `/klasifikasi` |
| **SAW** | “Dari yang berisiko, siapa paling urgent?” | Skor 0–1, peringkat, kelas Tinggi/Sedang/Rendah | `/prioritas` |
| **Naive Bayes** | Pembanding akademik | Label + probabilitas | `/klasifikasi` |

C4.5 dipilih karena **dapat dibaca manusia** (pohon dan aturan) dan cocok untuk data kategorikal. SAW dipilih karena **transparan**: setiap kontribusi kriteria bisa ditelusuri.

> **Catatan penting:** akurasi C4.5 yang sangat tinggi (99,58%) terjadi karena label mitra pada dasarnya diturunkan dari aturan yang sama. Ini adalah **validasi aturan**, bukan bukti bahwa model dapat memprediksi masa depan.

## 4. Teknologi

| Lapisan | Teknologi | Catatan |
|---|---|---|
| Framework | Next.js 16 (App Router) | Server component, route handler, server action |
| UI | React 19 | `useActionState` untuk form |
| Bahasa | TypeScript 5.6 (`strict`) | Alias `@/*` |
| Styling | Tailwind CSS v4 | Tanpa `tailwind.config.js`; tema via `@theme` |
| Database | SQLite via `node:sqlite` | Bawaan Node 22.5+, tanpa ORM |
| Algoritma | Ditulis sendiri | `lib/c45.ts`, `lib/saw.ts`, `lib/naivebayes.ts` |
| PDF | Cetak browser | `window.print()` + CSS `@media print` |

Tidak ada library machine learning, ORM, atau chart. Semua perhitungan dapat diaudit dari kode.

## 5. Angka Kunci

| Metrik | Nilai |
|---|---:|
| Total keluarga | 949 |
| Berisiko (`V`) | 326 (34,4%) |
| Tidak berisiko (`X`) | 623 |
| Belum didampingi | 279 (85,6% dari berisiko) |
| Sudah didampingi | 47 |
| Prioritas Tinggi / Sedang / Rendah | 65 / 98 / 163 |
| Akurasi C4.5 (5-fold CV) | 99,58% |
| Akurasi Naive Bayes | 93,47% |
| Anomali label vs aturan BKKBN | 4 |
| Faktor terbanyak | jamban 258, non-KB 248 |

## 6. Cara Menjalankan

Prasyarat: **Node.js 22.5+** (karena `node:sqlite`) dan npm.

```bash
cd sipenting
npm install
npm run dev
```

Buka `http://localhost:3000`. Database `data/sipenting.db` dibuat otomatis dan di-seed dari `data/seed.json` pada request pertama.

Untuk mode produksi:

```bash
npm run build
npm start
```

**Reset data:** hentikan server, hapus `data/sipenting.db`, `data/sipenting.db-wal`, dan `data/sipenting.db-shm`, lalu jalankan ulang.

## 7. Peta Folder

```
sipenting/
├─ app/            route, halaman, server action, API ekspor
├─ components/     komponen UI, form, navigasi, pohon
├─ lib/            algoritma, database, tipe, format
├─ data/           seed.json (database dibuat saat runtime)
├─ docs/           dokumentasi ini
├─ package.json    dependensi & skrip
└─ next.config.ts  konfigurasi Next.js
```

## 8. Batasan yang Perlu Diketahui

- **Tanpa autentikasi.** Siapa pun yang membuka aplikasi dapat melihat data dan mencatat pendampingan. Mode `?real=1` menampilkan nama asli tanpa proteksi.
- **SQLite lokal.** Cocok untuk prototipe satu server; bukan untuk banyak penulis bersamaan.
- **Model di-cache.** Perubahan data keluarga baru terlihat setelah server restart; data pendampingan tidak memengaruhi model.
- **Aturan kesejahteraan.** Implementasi memberi skor SAW tertinggi pada peringkat `1`; data mitra menunjukkan peringkat 1 berisiko tinggi, tetapi komentar kode menyebut “1 = paling sejahtera”. Definisi resmi perlu dikonfirmasi.
- **Bukan pengganti verifikasi lapangan.** Hasil prediksi adalah alat bantu.

## 9. Dokumen Selanjutnya

- [README](README.md) — daftar isi lengkap.
- [01-alur-sistem](01-alur-sistem.md) — perjalanan data dari CSV sampai laporan.
- [02-konsep-saw](02-konsep-saw.md) dan [03-konsep-c45](03-konsep-c45.md) — teori + contoh hitung.
- [04-relasi-antar-file](04-relasi-antar-file.md) — peta dependensi.
- [05-glosarium](05-glosarium.md) — istilah.
