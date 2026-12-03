# tsconfig.json

## 1. Ringkasan

Konfigurasi TypeScript untuk proyek Next.js. Menetapkan target ES2022, mode `strict`, resolusi modul `bundler`, dukungan JSX React otomatis, dan alias impor `@/*` ke root proyek.

## 2. Jenis File

- **Konfigurasi compiler** (JSON dengan komentar tidak diizinkan di file ini).
- Dibaca oleh `tsc`, editor, dan `next build`.

## 3. Dependensi

**Import dari dalam project:** tidak ada.
**Import dari library luar:** tipe dari paket yang terpasang di `node_modules`.

## 4. Dipakai Oleh

- `next build` — pemeriksaan tipe.
- Editor/IDE — autocomplete dan navigasi.
- `tsc --noEmit` jika dijalankan manual.

## 5. Penjelasan Field

### `target: "ES2022"`
- **Tujuan:** output JavaScript modern; mendukung fitur seperti `Array.at`, top-level await (sesuai konteks), dan class field.

### `lib: ["dom", "dom.iterable", "esnext"]`
- **Tujuan:** menyediakan tipe DOM (untuk client component) dan fitur ESNext.

### `allowJs: true`
- **Tujuan:** mengizinkan file `.js`/`.mjs` (mis. `postcss.config.mjs`) ikut dianalisis.

### `skipLibCheck: true`
- **Tujuan:** melewati pemeriksaan tipe file deklarasi library; mempercepat build dan menghindari konflik tipe antar paket.

### `strict: true`
- **Tujuan:** mengaktifkan semua pemeriksaan ketat (`strictNullChecks`, `noImplicitAny`, dll.).
- **Konsekuensi:** nilai `null`/`undefined` harus ditangani; kode di `lib/` banyak memakai fallback karena ini.

### `noEmit: true`
- **Tujuan:** TypeScript hanya memeriksa tipe; kompilasi sebenarnya dilakukan Next.js/SWC.

### `esModuleInterop: true`
- **Tujuan:** memungkinkan impor default dari modul CommonJS.

### `module: "esnext"`, `moduleResolution: "bundler"`
- **Tujuan:** sintaks ESM dan resolusi ala bundler (tanpa ekstensi wajib), cocok untuk Next.js.

### `resolveJsonModule: true`
- **Tujuan:** mengizinkan `import seed from "./seed.json"` (dipakai `lib/db.ts`).

### `isolatedModules: true`
- **Tujuan:** memastikan setiap file dapat dikompilasi terpisah; mencegah pola yang tidak aman untuk transpiler.

### `jsx: "react-jsx"`
- **Tujuan:** JSX otomatis tanpa `import React` di setiap file.

### `incremental: true`
- **Tujuan:** menyimpan informasi build untuk kompilasi berikutnya (file `.tsbuildinfo`).

### `plugins: [{ name: "next" }]`
- **Tujuan:** integrasi TypeScript Next.js (mis. tipe route).

### `paths: { "@/*": ["./*"] }`
- **Tujuan:** alias impor. Contoh: `@/lib/saw` → `./lib/saw` dari root `sipenting/`.

### `include` / `exclude`
- **Include:** `next-env.d.ts`, semua `.ts`/`.tsx`, dan tipe generated `.next`.
- **Exclude:** `node_modules`.

## 6. Penjelasan Kode Per Blok

**Alias path:**

```json
"paths": {
  "@/*": ["./*"]
}
```

Base URL default adalah folder `tsconfig.json` (`sipenting/`). Karena itu `@/lib/types` menunjuk `sipenting/lib/types.ts`. Next.js juga membaca alias ini untuk bundling.

**Pemeriksaan ketat:**

```json
"strict": true,
"skipLibCheck": true
```

`strict` menjaga kualitas kode aplikasi; `skipLibCheck` hanya melewati deklarasi pihak ketiga, bukan kode proyek.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[next build] --> B[baca tsconfig]
  B --> C[resolve alias @/*]
  C --> D[type-check strict]
  D --> E{error?}
  E -- ya --> F[build gagal]
  E -- tidak --> G[SWC compile]
```

## 8. Hubungan dengan File Lain

Semua file `.ts`/`.tsx` memakai aturan ini. Alias `@/` dipakai di hampir setiap impor. `next-env.d.ts` (generated) melengkapi tipe Next.js. `postcss.config.mjs` termasuk dalam `include` karena `allowJs`.

## 9. Tips Modifikasi

- **Menambah alias:** tambahkan entri di `paths`, mis. `"@components/*": ["./components/*"]`.
- **Memperketat:** tambahkan `noUnusedLocals`/`noUnusedParameters`; saat ini tidak aktif.
- **Jangan** mengubah `moduleResolution` menjadi `node` tanpa menguji ulang; Next.js mengharapkan `bundler`.
- **Jangan** mengedit `next-env.d.ts`; file itu dibuat otomatis.
