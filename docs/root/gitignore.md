# .gitignore

## 1. Ringkasan

Daftar file/folder yang tidak boleh masuk Git: dependensi, hasil build, file database, dan file environment. Tujuannya menjaga repositori tetap kecil dan mencegah data sensitif/database lokal ikut terunggah.

## 2. Jenis File

- **Konfigurasi Git** (teks biasa).
- Tidak memengaruhi runtime aplikasi.

## 3. Dependensi

**Import dari dalam project:** tidak ada.
**Import dari library luar:** tidak ada.

## 4. Dipakai Oleh

Git (`git status`, `git add`) dan layanan yang menghormati `.gitignore` (GitHub, Vercel, dsb.).

## 5. Penjelasan Baris

| Pola | Arti |
|---|---|
| `node_modules/` | dependensi hasil `npm install` |
| `.next/` | output build/dev Next.js |
| `out/` | output ekspor statis (jika dipakai) |
| `*.tsbuildinfo` | cache incremental TypeScript |
| `next-env.d.ts` | file tipe generated Next.js |
| `.env*` | semua file environment, termasuk `.env.local` |
| `data/sipenting.db` | database SQLite utama |
| `data/sipenting.db-shm` | shared-memory WAL SQLite |
| `data/sipenting.db-wal` | write-ahead log SQLite |

**Catatan penting:** `data/seed.json` **tidak** diabaikan, sehingga data awal ikut repositori. Database `.db*` diabaikan karena dibuat ulang otomatis dari seed.

## 6. Penjelasan Kode Per Blok

```gitignore
node_modules/
.next/
out/
*.tsbuildinfo
next-env.d.ts
.env*
data/sipenting.db
data/sipenting.db-shm
data/sipenting.db-wal
```

Pola `.env*` mencakup `.env`, `.env.local`, `.env.production`, dan varian lain. Tiga pola database mencakup file utama serta dua file pendamping mode WAL; jika hanya `.db` yang diabaikan, `-wal` dan `-shm` bisa tertinggal dan menyebabkan konflik.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[git add .] --> B{cocok .gitignore?}
  B -- ya --> C[diabaikan]
  B -- tidak --> D[masuk staging]
```

## 8. Hubungan dengan File Lain

Melindungi `data/sipenting.db` yang dibuat [`lib/db.ts`](../lib/db.md). `next-env.d.ts` diabaikan karena dibuat ulang oleh Next.js. `node_modules` dan `.next` tidak perlu didokumentasikan isinya.

## 9. Tips Modifikasi

- **Menambah file rahasia:** tambahkan pola sebelum commit pertama file tersebut; Git tidak mengabaikan file yang sudah terlacak.
- **File sudah terlacak:** jalankan `git rm --cached <file>` lalu commit.
- **Jangan** mengabaikan `data/seed.json`; tanpa file itu database tidak bisa di-seed.
- **Jangan** menghapus pola `.env*`; risiko kebocoran kredensial.
