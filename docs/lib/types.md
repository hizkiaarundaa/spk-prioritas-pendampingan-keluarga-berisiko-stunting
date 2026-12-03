# lib/types.ts

## 1. Ringkasan

File ini adalah **sumber kebenaran untuk tipe data dan konstanta domain** SIPENTING. Di sini didefinisikan bentuk satu keluarga, satu catatan pendampingan, daftar tujuh faktor penapisan, tiga faktor sasaran, sepuluh fitur model, serta label jenis pendampingan dan helper untuk membaca kode pendampingan/peringkat.

## 2. Jenis File

- **Type & constant module** TypeScript.
- Tidak memakai `"use client"` atau `"use server"`.
- Bisa diimpor oleh server maupun client component karena hanya berisi tipe, array konstanta, dan fungsi murni.

## 3. Dependensi

**Import dari dalam project:** tidak ada (file paling dasar).
**Import dari library luar:** tidak ada.

## 4. Dipakai Oleh

Hampir seluruh project: [`lib/saw.ts`](saw.md), [`lib/rule.ts`](rule.md), [`lib/db.ts`](db.md), [`lib/model.ts`](model.md), [`lib/analytics.ts`](analytics.md), halaman `app/*`, komponen `ui`, `screening-form`, `pendampingan-form`, dan kedua route ekspor.

## 5. Penjelasan Fungsi / Komponen

### `YaTidak = "V" | "X" | "-"`
- **Tujuan:** nilai khas data KRS. `V` = ya/terpenuhi, `X` = tidak, `-` = tidak relevan/kosong.
- **Catatan:** sebagian besar logika hanya mengecek `=== "V"`, sehingga `"-"` diperlakukan seperti tidak.

### `Keluarga`
- **Tujuan:** merepresentasikan satu baris tabel `keluarga`.
- **Field penting:**
  - `id`, `desa`, `rt`, `dusun`, `no`, `kki`, `kepala`, `istri` — identitas dan wilayah.
  - `anak023`, `anak2459`, `pus`, `pusHamil` — sasaran program.
  - `air`, `jamban`, `muda`, `tua`, `dekat`, `banyak`, `bukanKb` — tujuh faktor penapisan.
  - `kategori` — label mitra `"V"` (berisiko) / `"X"`.
  - `peringkat` — peringkat kesejahteraan (`"0"`–`"4"`, disimpan sebagai string).
  - `pendampingan` — kode jenis pendampingan yang sudah diterima (bisa gabungan dipisah koma).

### `Pendampingan`
- **Tujuan:** satu catatan kunjungan yang diinput melalui aplikasi.
- **Field:** `id`, `keluargaId`, `tanggal`, `jenis`, `petugas`, `catatan`, `createdAt`.
- **Field join opsional:** `kepala`, `desa`, `rt` diisi dari query `LEFT JOIN keluarga`.

### `DataRow = Record<string, string>`
- **Tujuan:** format netral untuk algoritma C4.5/Naive Bayes, agar tidak terikat tipe `Keluarga`.

### `FAKTOR_PENAPISAN`
- **Tujuan:** tujuh variabel penapisan BKKBN beserta label panjang dan pendek.
- **Isi:** `air`, `jamban`, `muda`, `tua`, `dekat`, `banyak`, `bukanKb`.
- **Dipakai:** `FITUR_MODEL`, form skrining, daftar fitur di halaman klasifikasi.

### `FAKTOR_SASARAN`
- **Tujuan:** tiga variabel sasaran yang tidak menentukan risiko tetapi menaikkan prioritas.
- **Isi:** `anak023` (baduta), `anak2459` (balita), `pusHamil`.

### `FITUR_MODEL`
- **Tujuan:** gabungan 7 faktor penapisan + 3 faktor sasaran = **10 fitur** untuk C4.5 dan Naive Bayes.
- **Catatan:** `pus` **tidak** termasuk fitur model.

### `PENDAMPINGAN_LABEL`
- **Tujuan:** memetakan kode `"1"`–`"8"` ke nama program.
- **Isi:** rujukan, bansos, KIE, Elsimil, EPPGBM, BAAS, PMT, “Tidak ada”.

### `pendampinganLabel(kode): string`
- **Tujuan:** menerjemahkan kode tunggal atau gabungan (`"1,3"`) menjadi label dipisah koma.
- **Contoh:** `"1,3"` → `"Fasilitasi rujukan, Fasilitasi KIE"`.
- **Edge case:** kode kosong → `"Tidak ada"`; kode tak dikenal dikembalikan apa adanya.

### `belumDidampingi(kode): boolean`
- **Tujuan:** menentukan apakah keluarga belum menerima pendampingan.
- **Aturan:** `true` jika kosong, atau semua bagian bernilai `"8"`/kosong.
- **Catatan:** catatan baru di tabel `pendampingan` dicek terpisah lewat `logSet`, bukan di fungsi ini.

### `peringkatLabel(kode): string`
- **Tujuan:** menampilkan peringkat kesejahteraan.
- **Aturan:** `0`/kosong → `"Belum teridentifikasi"`; `≥10` → `"> 4"`; selain itu angka apa adanya.
- **Catatan:** data seed memakai `"0"` untuk belum teridentifikasi.

## 6. Penjelasan Kode Per Blok

**Definisi fitur model:**

```ts
export const FITUR_MODEL = [
  ...FAKTOR_PENAPISAN,
  ...FAKTOR_SASARAN,
] as const;
```

Spread operator menggabungkan dua array `as const`; hasilnya tuple 10 elemen yang tipenya sempit. Urutan ini penting karena menjadi urutan kolom pada form dan urutan fitur saat training.

**Membaca pendampingan gabungan:**

```ts
return kode
  .split(",")
  .map((k) => PENDAMPINGAN_LABEL[k.trim()] ?? k)
  .join(", ");
```

Data mitra dapat mencatat beberapa intervensi sekaligus. Fungsi ini memecah koma, memetakan tiap kode, dan menyatukan kembali.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[FAKTOR_PENAPISAN 7 item] --> C[FITUR_MODEL]
  B[FAKTOR_SASARAN 3 item] --> C
  C --> D[lib/model.ts: 10 fitur training]
  C --> E[form skrining: 10 checkbox]
  C --> F[CSV: urutan kolom]
  G[PENDAMPINGAN_LABEL] --> H[pendampinganLabel]
  I[peringkat string] --> J[peringkatLabel]
  K[kode pendampingan] --> L[belumDidampingi]
```

## 8. Hubungan dengan File Lain

`lib/db.ts` memakai `Keluarga` dan `Pendampingan` untuk tipe query. `lib/model.ts` memakai `FITUR_MODEL` untuk membentuk `DataRow`. `lib/saw.ts` memakai `Keluarga`. Halaman dan komponen memakai konstanta untuk menampilkan label. Mengubah `FITUR_MODEL` akan mengubah model, form skrining, CSV, dan pohon secara serentak.

## 9. Tips Modifikasi

- **Menambah faktor penapisan:** tambah ke `FAKTOR_PENAPISAN`, tambah kolom di tabel `keluarga` dan seed, lalu sesuaikan `nilaiKriteria`/`aturanBkkbn`. Model akan otomatis memakai fitur baru.
- **Mengubah label:** aman untuk tampilan, tetapi jangan mengubah `key` karena dipakai sebagai nama kolom database dan fitur model.
- **Menambah jenis pendampingan:** tambah kode baru di `PENDAMPINGAN_LABEL`; form otomatis menampilkan kecuali kode `"8"`.
- **Jangan** mengubah urutan `FITUR_MODEL` tanpa menguji ulang, karena urutan memengaruhi tampilan form dan hasil `toDataRow`.
