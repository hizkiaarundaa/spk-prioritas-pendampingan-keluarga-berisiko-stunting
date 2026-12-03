# components/print-button.tsx

## 1. Ringkasan

Tombol kecil **“Cetak / PDF”** yang memanggil `window.print()`. Dipakai di halaman laporan; pengguna dapat memilih “Save as PDF” di dialog cetak browser.

## 2. Jenis File

- **Client Component** (`"use client"`) karena memakai event `onClick` dan API browser.
- Tidak menerima props.

## 3. Dependensi

**Import dari dalam project:** tidak ada.
**Import dari library luar:** tidak ada (React otomatis).

## 4. Dipakai Oleh

[`app/laporan/page.tsx`](../app/laporan/page.md).

## 5. Penjelasan Fungsi / Komponen

### `PrintButton()`
- **Tujuan:** memicu dialog cetak browser.
- **Markup:** `<button>` dengan ikon printer SVG inline dan teks “Cetak / PDF”.
- **Styling:** border slate, latar putih, bayangan kecil, hover abu.
- **Catatan:** tombol ini dibungkus `no-print` oleh halaman laporan, sehingga tidak ikut tercetak.

## 6. Penjelasan Kode Per Blok

```tsx
<button onClick={() => window.print()} className="...">
  <svg viewBox="0 0 24 24" ...>
    <path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5..." />
    <rect x="6" y="14" width="12" height="7" rx="1" />
  </svg>
  Cetak / PDF
</button>
```

`window.print()` membuka dialog cetak. Ikon digambar inline agar tidak menambah dependensi; `stroke="currentColor"` membuatnya mengikuti warna teks tombol.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[Klik tombol] --> B[window.print]
  B --> C[dialog cetak browser]
  C --> D[Save as PDF / printer]
```

## 8. Hubungan dengan File Lain

Halaman laporan merender tombol ini di header yang diberi class `no-print`. Aturan `@media print` di [`app/globals.css`](../app/globals.css.md) menyembunyikan elemen tersebut saat mencetak.

## 9. Tips Modifikasi

- **Nama file PDF:** browser memakai judul dokumen; ubah `metadata.title` di `app/layout.tsx` jika perlu.
- **Cetak otomatis:** hindari `window.print()` saat mount; browser modern memblokir atau mengganggu pengguna.
- **Gaya cetak:** atur lewat `@media print` di `globals.css`, bukan di komponen ini.
