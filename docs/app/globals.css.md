# app/globals.css

## 1. Ringkasan

Style global aplikasi: impor Tailwind CSS v4, definisi font, selection color, scrollbar tipis untuk tabel panjang, dan aturan khusus cetak (`.no-print`, `.print-full`, `.print-break`).

## 2. Jenis File

- **Global stylesheet** (CSS).
- Diimpor sekali oleh `app/layout.tsx`.

## 3. Dependensi

**Import dari dalam project:** tidak ada.
**Import dari library luar:** `tailwindcss` melalui `@import "tailwindcss"`.

## 4. Dipakai Oleh

[`app/layout.tsx`](layout.md) — satu-satunya importer.

## 5. Penjelasan Blok / Aturan

### `@import "tailwindcss";`
- **Tujuan:** memuat Tailwind v4. Tidak ada `tailwind.config` terpisah; konfigurasi tema memakai `@theme`.

### `@theme { --font-sans: ... }`
- **Tujuan:** mendefinisikan stack font utama (Segoe UI, Inter, system UI).
- **Efek:** utility `font-sans` dan default body memakai stack ini.

### `html { -webkit-text-size-adjust: 100%; }`
- **Tujuan:** mencegah Safari/iOS memperbesar teks otomatis.

### `body { font-family; font-variant-numeric: tabular-nums; }`
- **Tujuan:** angka lebar sama, sehingga kolom tabel rata.

### `::selection`
- **Tujuan:** warna seleksi hijau sesuai tema.

### `.table-scroll`
- **Tujuan:** scrollbar tipis dan warna thumb slate.
- **Catatan:** dipakai bersama `overflow-x-auto` pada tabel.

### `@media print`
- `.no-print { display: none !important; }` — menyembunyikan tombol/filter.
- `body { background: #fff; }` — menghindari latar abu saat cetak.
- `.print-full { margin/padding 0; max-width none; }` — laporan memenuhi halaman.
- `.print-break { break-inside: avoid; }` — mencegah blok terpotong.

## 6. Penjelasan Kode Per Blok

```css
@theme {
  --font-sans: "Segoe UI", "Inter", ui-sans-serif, system-ui, -apple-system,
    "Helvetica Neue", Arial, sans-serif;
}
```

Tailwind v4 membaca variabel ini untuk menghasilkan `font-sans`. Tidak perlu file konfigurasi terpisah.

```css
@media print {
  .no-print { display: none !important; }
  .print-full { margin: 0 !important; padding: 0 !important; max-width: none !important; }
}
```

Halaman laporan memakai `no-print` pada header/tombol dan `print-full` pada wrapper, sehingga PDF hanya berisi konten.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[@import tailwindcss] --> B[@theme font]
  B --> C[utility class di komponen]
  C --> D[table-scroll]
  C --> E[print-full / no-print / print-break]
  E --> F[@media print]
  F --> G[PDF bersih tanpa navigasi]
```

## 8. Hubungan dengan File Lain

Layout memuat file ini. Halaman laporan memakai `no-print`, `print-full`, dan `print-break`. Tabel di dashboard/data/prioritas memakai `table-scroll`.

## 9. Tips Modifikasi

- **Mengubah font:** ubah `--font-sans`; pastikan font tersedia atau tambahkan `next/font`.
- **Print:** jika menambah komponen yang tidak boleh tercetak, beri class `no-print`.
- **Jangan** menghapus `@import "tailwindcss"`; seluruh utility akan hilang.
- **Tailwind v4:** konfigurasi tema dilakukan di CSS (`@theme`), bukan `tailwind.config.js`.
