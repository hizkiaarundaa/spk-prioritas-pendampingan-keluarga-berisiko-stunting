# postcss.config.mjs

## 1. Ringkasan

Konfigurasi PostCSS yang menghubungkan **Tailwind CSS v4** ke pipeline build Next.js. Hanya ada satu plugin: `@tailwindcss/postcss`.

## 2. Jenis File

- **Konfigurasi build** (ESM, `.mjs`).
- Dibaca otomatis oleh Next.js saat memproses CSS.

## 3. Dependensi

**Import dari dalam project:** tidak ada.
**Import dari library luar:** `@tailwindcss/postcss` (dideklarasikan di `package.json`).

## 4. Dipakai Oleh

Next.js saat mengompilasi [`app/globals.css`](../app/globals.css.md).

## 5. Penjelasan Field

### `plugins: { "@tailwindcss/postcss": {} }`
- **Tujuan:** mengaktifkan plugin Tailwind v4.
- **Catatan:** tidak ada opsi tambahan; konfigurasi tema dilakukan di CSS melalui `@theme`, bukan di file ini.
- **Perbedaan v4:** tidak perlu `tailwind.config.js` dan tidak perlu `autoprefixer` terpisah (sudah ditangani).

## 6. Penjelasan Kode Per Blok

```js
const config = {
  plugins: {
    "@tailwindcss/postcss": {},
  },
};

export default config;
```

Objek plugin kosong berarti memakai default. Ekspor default diperlukan agar PostCSS menemukan konfigurasi.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[next build/dev] --> B[PostCSS baca config]
  B --> C[Tailwind plugin]
  C --> D[scan app/components untuk class]
  D --> E[hasilkan CSS]
```

## 8. Hubungan dengan File Lain

`app/globals.css` memakai `@import "tailwindcss"`, yang diproses plugin ini. Jika plugin dihapus, seluruh utility Tailwind hilang dan tampilan menjadi tanpa style. `package.json` harus memuat `@tailwindcss/postcss` dan `tailwindcss`.

## 9. Tips Modifikasi

- **Menambah plugin:** tambahkan entri baru di `plugins`, mis. `autoprefixer` (biasanya tidak perlu di v4).
- **Konfigurasi tema:** lakukan di `globals.css` (`@theme`), bukan di sini.
- **Jangan** mengganti nama file menjadi `postcss.config.js` tanpa memastikan `"type": "module"`; proyek memakai `.mjs` agar aman.
