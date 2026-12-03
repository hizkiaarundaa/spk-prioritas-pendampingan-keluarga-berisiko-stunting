# lib/rule.ts

## 1. Ringkasan

File ini menyimpan **aturan penapisan BKKBN** yang menjadi dasar label mitra, menghitung jumlah faktor yang terpenuhi, mengambil daftar faktor aktif, dan memetakan faktor risiko ke rekomendasi program. Aturan inilah yang “ditemukan kembali” oleh C4.5 dan dipakai untuk memvalidasi 949 baris data.

## 2. Jenis File

- **Utility domain** TypeScript murni.
- Tidak memakai directive client/server.

## 3. Dependensi

**Import dari dalam project:** [`lib/types.ts`](types.md) — tipe `Keluarga`.
**Import dari library luar:** tidak ada.

## 4. Dipakai Oleh

- [`lib/model.ts`](model.md) — mendeteksi anomali label.
- [`lib/analytics.ts`](analytics.md) — rekomendasi program per desa.
- [`components/ui.tsx`](../components/ui.md) — chip faktor.
- Halaman dashboard, data, klasifikasi, prioritas, pendampingan, laporan.
- Route ekspor prioritas.

## 5. Penjelasan Fungsi / Komponen

### `aturanBkkbn(k): boolean`
- **Tujuan:** menerapkan aturan penapisan standar.
- **Rumus:** berisiko jika
  `jamban = V` **ATAU** `air = V` **ATAU** (`bukanKb = V` **DAN** (`tua = V` **ATAU** `banyak = V`)).
- **Parameter:** satu `Keluarga`.
- **Return:** `true` jika berisiko.
- **Contoh:** `{ jamban:"V" }` → `true`; `{ bukanKb:"V", tua:"X", banyak:"X" }` → `false`.
- **Catatan:** `muda` dan `dekat` **tidak** masuk aturan inti, meskipun tetap dihitung sebagai faktor pada SAW. Ini sesuai aturan yang dipakai mitra dan diverifikasi pada 945/949 baris.

### `jumlahFaktor(k): number`
- **Tujuan:** menghitung berapa dari tujuh faktor penapisan yang bernilai `"V"`.
- **Return:** 0–7.
- **Catatan:** duplikasi logika dengan `nilaiKriteria` di `saw.ts`; keduanya harus diubah bersamaan.

### `faktorAktif(k): { key, label, pendek }[]`
- **Tujuan:** mengambil daftar faktor yang terpenuhi untuk ditampilkan sebagai badge.
- **Return:** array objek faktor, urut sesuai daftar internal (air, jamban, muda, tua, dekat, banyak, bukanKb).
- **Edge case:** tidak ada faktor → array kosong; UI menampilkan “Tidak ada faktor”.

### `programUntukFaktor(key): string`
- **Tujuan:** memetakan faktor dominan ke rekomendasi intervensi.
- **Pemetaan:**
  - `jamban` → “Pemicuan STBM dan bantuan jamban layak”
  - `air` → “Penyediaan akses air minum layak”
  - `bukanKb` → “KIE KB dan layanan kontrasepsi modern”
  - `tua`/`muda`/`dekat`/`banyak` → “Konseling 4 Terlalu dan kesehatan reproduksi”
  - default → “KIE gizi dan pemantauan pertumbuhan”
- **Catatan:** hanya memakai faktor **pertama** pada halaman prioritas/data; jika keluarga punya beberapa faktor, rekomendasi lain tidak ditampilkan.

## 6. Penjelasan Kode Per Blok

**Aturan inti:**

```ts
return (
  k.jamban === "V" ||
  k.air === "V" ||
  (k.bukanKb === "V" && (k.tua === "V" || k.banyak === "V"))
);
```

Tiga jalur risiko: sanitasi (jamban), air minum, dan kombinasi non-KB dengan usia/paritas. Tanda kurung pada jalur ketiga wajib; tanpa itu, `bukanKb` saja akan dianggap berisiko.

**Rekomendasi program:**

```ts
switch (key) {
  case "jamban": return "Pemicuan STBM dan bantuan jamban layak";
  case "air": return "Penyediaan akses air minum layak";
  case "bukanKb": return "KIE KB dan layanan kontrasepsi modern";
  ...
}
```

Switch membuat pemetaan mudah dibaca dan aman terhadap nilai tak dikenal karena ada `default`.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[aturanBkkbn] --> B{jamban V?}
  B -- ya --> T[true]
  B -- tidak --> C{air V?}
  C -- ya --> T
  C -- tidak --> D{bukanKb V?}
  D -- tidak --> F[false]
  D -- ya --> E{tua V atau banyak V?}
  E -- ya --> T
  E -- tidak --> F
```

## 8. Hubungan dengan File Lain

`model.ts` membandingkan `k.kategori` dengan `aturanBkkbn(k)` untuk menemukan 4 anomali. `analytics.ts` memakai `programUntukFaktor` untuk rekomendasi per desa. Halaman menampilkan `faktorAktif` dan rekomendasi. Jika aturan berubah, label validasi dan rekomendasi ikut berubah.

## 9. Tips Modifikasi

- **Mengubah aturan:** ubah `aturanBkkbn`, lalu periksa jumlah anomali di halaman klasifikasi. Saat ini 4 dari 949.
- **Menambah faktor ke aturan:** pastikan juga menyesuaikan dokumentasi dan pengujian; C4.5 akan menemukan pola baru dan akurasi bisa berubah.
- **Rekomendasi:** aman diubah untuk kebutuhan program, tetapi jangan mengubah `key` faktor.
- **Duplikasi:** `jumlahFaktor` dan `nilaiKriteria` menghitung hal sama; jika menambah faktor, ubah keduanya agar tidak terjadi ketidaksesuaian.
