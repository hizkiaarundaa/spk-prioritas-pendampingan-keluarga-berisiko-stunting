# lib/db.ts

## 1. Ringkasan

Lapisan **basis data SQLite** untuk SIPENTING. File ini membuat koneksi `node:sqlite`, membuat tabel `keluarga` dan `pendampingan`, melakukan seeding 949 baris dari `data/seed.json` saat database kosong, serta menyediakan query baca/tulis yang dipakai seluruh halaman.

## 2. Jenis File

- **Server-only utility** (mengimpor `node:sqlite`, `node:fs`, `node:path`).
- Tidak memakai `"use server"`; ini bukan server action, melainkan modul yang hanya boleh dieksekusi di server.
- Tidak boleh diimpor ke client component.

## 3. Dependensi

**Import dari dalam project:**
- [`data/seed.json`](../data/seed.md) — 949 baris data awal.
- [`lib/types.ts`](types.md) — tipe `Keluarga` dan `Pendampingan`.

**Import dari library luar / Node:**
- `node:sqlite` (`DatabaseSync`) — driver SQLite bawaan Node 22.5+.
- `node:fs` (`mkdirSync`) — memastikan folder `data/`.
- `node:path` — menyusun path database.

## 4. Dipakai Oleh

[`lib/model.ts`](model.md), [`app/actions.ts`](../app/actions.md), halaman dashboard/data/prioritas/pendampingan/laporan, dan kedua route ekspor.

## 5. Penjelasan Fungsi / Komponen

### `DB_DIR`, `DB_PATH`
- **Tujuan:** lokasi database `data/sipenting.db` relatif terhadap `process.cwd()`.
- **Catatan:** saat `npm run dev`/`start`, `cwd` adalah folder `sipenting`.

### `globalThis.__sipentingDb`
- **Tujuan:** singleton agar hot reload Next.js tidak membuka koneksi baru terus-menerus.
- **Catatan:** di produksi satu proses tetap memakai satu koneksi.

### `createDb(): DatabaseSync`
- **Tujuan:** membuat/membuka database dan menyiapkan skema.
- **Langkah:**
  1. `mkdirSync(DB_DIR, { recursive: true })`.
  2. Buka `DatabaseSync(DB_PATH)`.
  3. Jalankan `PRAGMA journal_mode = WAL`.
  4. `CREATE TABLE IF NOT EXISTS keluarga (...)`.
  5. `CREATE TABLE IF NOT EXISTS pendampingan (...)`.
  6. Hitung `SELECT COUNT(*) FROM keluarga`.
  7. Jika 0, baca seed dan `INSERT` semua baris dalam satu transaksi (`BEGIN`/`COMMIT`, `ROLLBACK` saat error).
- **Catatan:** tidak ada migrasi versi; perubahan skema harus dilakukan manual atau dengan menghapus database.

### `getDb(): DatabaseSync`
- **Tujuan:** mengembalikan koneksi singleton, membuatnya sekali jika belum ada.
- **Return:** `DatabaseSync`.

### `getAllKeluarga(): Keluarga[]`
- **Tujuan:** mengambil semua baris, urut `id`.
- **Return:** array 949 keluarga.
- **Catatan:** dipanggil hampir setiap request; tidak ada cache di level query.

### `getKeluargaById(id): Keluarga | null`
- **Tujuan:** mengambil satu keluarga untuk detail atau form pendampingan.
- **Return:** `Keluarga` atau `null`.
- **Catatan:** memakai parameter binding `?`, aman dari SQL injection.

### `getPendampingan(): Pendampingan[]`
- **Tujuan:** mengambil riwayat catatan, terbaru di atas.
- **Cara kerja:** `LEFT JOIN keluarga` untuk mengambil `kepala`, `desa`, `rt`; urut `tanggal DESC, id DESC`.
- **Return:** array catatan (bisa kosong).

### `addPendampingan(input): number`
- **Tujuan:** menyimpan satu catatan kunjungan.
- **Parameter:** `keluargaId`, `tanggal`, `jenis`, `petugas`, `catatan?`.
- **Return:** `lastInsertRowid` sebagai number.
- **Catatan:** validasi wajib (tanggal/jenis/petugas) dilakukan di `app/actions.ts`, bukan di sini.

### `getKeluargaSudahDidampingi(): Set<number>`
- **Tujuan:** daftar id keluarga yang punya catatan baru di tabel `pendampingan`.
- **Return:** `Set<number>` untuk pengecekan cepat `logSet.has(id)`.
- **Catatan:** berbeda dari kolom `pendampingan` yang berasal dari data mitra; status “sudah” = kolom lama **atau** ada catatan baru.

## 6. Penjelasan Kode Per Blok

**Skema dan WAL:**

```ts
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS keluarga (...);
  CREATE TABLE IF NOT EXISTS pendampingan (...);
`);
```

WAL memungkinkan baca dan tulis bersamaan; cocok untuk prototipe lokal. Tidak ada foreign key constraint antara `pendampingan.keluargaId` dan `keluarga.id`, sehingga integritas dijaga di aplikasi.

**Seeding transaksional:**

```ts
db.exec("BEGIN");
try {
  for (const r of seedData as SeedRow[]) insert.run(...);
  db.exec("COMMIT");
} catch (err) {
  db.exec("ROLLBACK");
  throw err;
}
```

Semua 949 baris masuk sekaligus atau tidak sama sekali. Ini mencegah database setengah terisi jika ada baris bermasalah.

**Query dengan join:**

```ts
`SELECT p.id, p.keluargaId, ..., k.kepala, k.desa, k.rt
 FROM pendampingan p
 LEFT JOIN keluarga k ON k.id = p.keluargaId
 ORDER BY p.tanggal DESC, p.id DESC`
```

`LEFT JOIN` dipakai agar catatan tetap tampil meskipun keluarga sudah dihapus (walaupun skenario itu belum ada).

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[getDb] --> B{global cache ada?}
  B -- ya --> Z[return db]
  B -- tidak --> C[createDb]
  C --> D[mkdir data]
  D --> E[buka sqlite + WAL]
  E --> F[create tables]
  F --> G{count keluarga = 0?}
  G -- ya --> H[seed 949 baris transaksi]
  G -- tidak --> I[lewati seed]
  H --> Z
  I --> Z
```

## 8. Hubungan dengan File Lain

`model.ts` memanggil `getAllKeluarga` untuk training. Halaman memanggil query sesuai kebutuhan. `actions.ts` memanggil `getKeluargaById` dan `addPendampingan`. Route ekspor memanggil `getAllKeluarga`. Database fisik `data/sipenting.db` dibuat otomatis dan diabaikan Git.

## 9. Tips Modifikasi

- **Reset data:** hentikan server, hapus `data/sipenting.db*`, jalankan ulang; seed akan dimuat kembali.
- **Menambah kolom:** ubah `CREATE TABLE`, `KELUARGA_COLUMNS`, tipe `Keluarga`, dan seed. Database lama tidak otomatis termigrasi.
- **Menambah tabel:** tambahkan DDL di `createDb` dan fungsi query baru.
- **Jangan** mengimpor file ini di client component; `node:sqlite` akan gagal di browser.
- **Produksi:** `node:sqlite` masih ditandai eksperimental di sebagian versi Node. Untuk aplikasi nyata, pertimbangkan PostgreSQL dan migrasi formal.
- **Keamanan:** tidak ada autentikasi/otorisasi di lapisan ini. Siapa pun yang bisa mengakses aplikasi dapat membaca/menulis data.
