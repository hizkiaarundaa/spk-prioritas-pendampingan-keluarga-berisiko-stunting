# next.config.ts

## 1. Ringkasan

Konfigurasi Next.js. Isinya sengaja minimal: hanya mengaktifkan **React Strict Mode**. Tidak ada custom webpack, redirect, rewrites, atau konfigurasi gambar.

## 2. Jenis File

- **Konfigurasi build** TypeScript, dibaca otomatis oleh Next.js.
- Dieksekusi di Node saat `dev`/`build`, bukan di browser.

## 3. Dependensi

**Import dari dalam project:** tidak ada.
**Import dari library luar:** `next` (tipe `NextConfig`).

## 4. Dipakai Oleh

Next.js CLI (`next dev`, `next build`, `next start`).

## 5. Penjelasan Field

### `reactStrictMode: true`
- **Tujuan:** mengaktifkan pemeriksaan tambahan React di pengembangan.
- **Efek:** komponen dirender dua kali di dev untuk mendeteksi efek samping; di produksi tidak.
- **Catatan:** peringatan yang muncul hanya di dev dan tidak memengaruhi hasil build.

## 6. Penjelasan Kode Per Blok

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
};

export default nextConfig;
```

Tipe `NextConfig` memberi autocomplete dan mencegah properti salah. Ekspor default wajib agar Next.js menemukan konfigurasi.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[next dev/build] --> B[baca next.config.ts]
  B --> C[reactStrictMode aktif]
  C --> D[kompilasi App Router]
```

## 8. Hubungan dengan File Lain

Tidak berhubungan langsung dengan `lib/` atau `app/`. Perubahan di sini memengaruhi seluruh proses build. `tsconfig.json` menyediakan tipe untuk file ini.

## 9. Tips Modifikasi

- **Menambah header keamanan:** gunakan `async headers()`.
- **Redirect:** gunakan `async redirects()`.
- **Gambar remote:** tambahkan `images.remotePatterns` jika memakai `next/image` dengan URL luar.
- **Jangan** menonaktifkan Strict Mode untuk “menghilangkan” peringatan; perbaiki efek sampingnya.
