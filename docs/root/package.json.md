# package.json

## 1. Ringkasan

Manifest proyek Next.js: nama, versi, skrip perintah, dan daftar dependensi. Tidak ada konfigurasi tambahan di file ini; seluruh pengaturan build berada di `next.config.ts`, `tsconfig.json`, dan `postcss.config.mjs`.

## 2. Jenis File

- **Konfigurasi proyek** (JSON).
- Dibaca oleh `npm`, `next`, dan alat build.

## 3. Dependensi

**Import dari dalam project:** tidak ada.
**Import dari library luar:** tidak ada (file data).

## 4. Dipakai Oleh

- `npm run dev|build|start` — menjalankan Next.js.
- `npm install` — memasang paket.
- Next.js dan TypeScript membaca `name`/`version` untuk metadata internal.

## 5. Penjelasan Field

### `name: "sipenting"`, `version: "0.1.0"`, `private: true`
- **Tujuan:** identitas paket; `private` mencegah publikasi tidak sengaja ke npm.

### `scripts`
- **`dev`** → `next dev`: server pengembangan dengan hot reload (default port 3000).
- **`build`** → `next build`: kompilasi produksi, cek tipe, dan optimasi.
- **`start`** → `next start`: menjalankan hasil build (harus setelah `build`).
- **Catatan:** tidak ada skrip `lint` atau `test`; verifikasi saat ini lewat `build` dan pengujian manual.

### `dependencies`
| Paket | Versi | Peran |
|---|---|---|
| `next` | ^16.0.0 | Framework App Router, server component, route handler, server action |
| `react` | ^19.0.0 | Library UI |
| `react-dom` | ^19.0.0 | Renderer DOM |

### `devDependencies`
| Paket | Versi | Peran |
|---|---|---|
| `tailwindcss` | ^4.0.0 | Utility CSS |
| `@tailwindcss/postcss` | ^4.0.0 | Plugin PostCSS untuk Tailwind v4 |
| `typescript` | ^5.6.0 | Pemeriksaan tipe |
| `@types/node` | ^24.0.0 | Tipe Node (termasuk `node:sqlite`) |
| `@types/react`, `@types/react-dom` | ^19.0.0 | Tipe React |

**Catatan penting:** tidak ada ORM, library chart, atau library machine learning. SQLite memakai `node:sqlite` bawaan Node, dan algoritma ditulis sendiri di `lib/`.

## 6. Penjelasan Kode Per Blok

```json
"scripts": {
  "dev": "next dev",
  "build": "next build",
  "start": "next start"
}
```

Tiga skrip minimum Next.js. `build` juga menjalankan pemeriksaan TypeScript; kegagalan tipe akan menggagalkan build.

```json
"dependencies": {
  "next": "^16.0.0",
  "react": "^19.0.0",
  "react-dom": "^19.0.0"
}
```

Hanya tiga dependensi runtime. `^` mengizinkan pembaruan minor; `package-lock.json` mengunci versi aktual.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[npm install] --> B[baca package.json]
  B --> C[unduh dependencies + devDependencies]
  C --> D[npm run dev/build/start]
  D --> E[Next.js membaca next.config.ts]
```

## 8. Hubungan dengan File Lain

`next.config.ts` mengatur perilaku Next.js. `tsconfig.json` mengatur TypeScript, termasuk alias `@/*`. `postcss.config.mjs` menghubungkan Tailwind. Menghapus `@tailwindcss/postcss` akan membuat `globals.css` gagal diproses.

## 9. Tips Modifikasi

- **Menambah library:** jalankan `npm install <paket>` agar `package.json` dan lockfile konsisten.
- **Mengganti port:** `next dev -p 4000` atau `next start -p 4000`.
- **Menambah skrip uji:** tambahkan `"test": "..."`; saat ini belum ada pengujian otomatis.
- **Jangan** mengubah `name` tanpa menyesuaikan dokumentasi/path.
- **Node:** `node:sqlite` memerlukan Node 22.5+; pastikan versi Node memadai sebelum `npm install`.
