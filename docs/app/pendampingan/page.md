# app/pendampingan/page.tsx

## 1. Ringkasan

Halaman **Pendampingan** (`/pendampingan`) untuk menindaklanjuti hasil SAW: daftar keluarga berisiko yang belum/sudah didampingi, pencarian, tab status, form catatan kunjungan, dan riwayat catatan. Halaman ini menutup siklus “data → prioritas → aksi”.

## 2. Jenis File

- **Server Component async** dengan `searchParams`.
- `dynamic = "force-dynamic"`.

## 3. Dependensi

**Import dari dalam project:**
- [`lib/db.ts`](../../lib/db.md) — `getAllKeluarga`, `getKeluargaById`, `getKeluargaSudahDidampingi`, `getPendampingan`.
- [`lib/saw.ts`](../../lib/saw.md) — `computeSaw`.
- [`lib/rule.ts`](../../lib/rule.md) — `faktorAktif`, `programUntukFaktor`.
- [`lib/format.ts`](../../lib/format.md) — `maskName`, `nf`, `tanggalIndo`.
- [`lib/types.ts`](../../lib/types.md) — `belumDidampingi`, `pendampinganLabel`.
- [`components/ui.tsx`](../../components/ui.md) — `Badge`, `Card`, `EmptyState`, `FactorChips`, `KategoriBadge`, `PageHeader`, `PrioritasBadge`, `SectionHeader`, `StatCard`.
- [`components/pendampingan-form.tsx`](../../components/pendampingan-form.md) — form catatan.
- [`components/icons.tsx`](../../components/icons.md) — ikon.

**Import dari library luar:** `next/link`.

## 4. Dipakai Oleh

Route `/pendampingan`; ditautkan dari sidebar, dashboard, halaman data/prioritas (`?keluarga=id`), dan pesan setelah simpan.

## 5. Penjelasan Komponen / Perhitungan

### `PendampinganPage({ searchParams })`
- **Query:** `tab` (`belum` default / `sudah` / `semua`), `q`, `page`, `keluarga` (id untuk form), `real`.
- **Data:**
  - `rows` 949; `risiko` 326.
  - `logs` semua catatan baru; `logSet` id yang punya catatan.
  - `saw = computeSaw(risiko)` → `rankMap` id → item (rank/tier).
- **Status:**
  - `sudah = risiko` yang kolom pendampingannya terisi **atau** ada di `logSet`.
  - `belum = risiko` yang belum di keduanya.
- **Daftar aktif:** `tab` menentukan `sudah`/`semua`/`belum`; lalu filter pencarian nama/desa/RT/dusun; pagination 20.
- **Selected:** `getKeluargaById(keluargaId)`; bisa keluarga `X` jika URL dimanipulasi, form tetap tampil.

### Kartu statistik
- Berisiko 326; sudah didampingi (279 belum → 47 sudah); belum 279; catatan baru = jumlah log.

### Form pendampingan
- **Komponen:** `PendampinganForm` menerima `keluargaId`, nama (sesuai mode), wilayah, faktor, rekomendasi.
- **Isi:** tanggal (default hari ini), jenis (1–7, tanpa “Tidak ada”), petugas, catatan opsional.
- **Aksi:** server action `simpanPendampingan`; setelah sukses, tiga path di-revalidate.

### Daftar keluarga
- **Tab:** Belum (279) / Sudah (47) / Semua (326).
- **Kolom:** nama + rank, wilayah, chip faktor, badge prioritas, status pendampingan + badge “Ada catatan baru”, aksi “Catat”.
- **Pencarian:** form GET; `tab` dipertahankan lewat hidden input.

### Riwayat
- **Sumber:** `logs` (join nama/desa/rt), terbaru di atas.
- **Kolom:** tanggal, keluarga, jenis, petugas, catatan.
- **Kosong:** `EmptyState` “Belum ada catatan”.

## 6. Penjelasan Kode Per Blok

**Dua sumber status:**

```ts
const sudah = risiko.filter((r) => !belumDidampingi(r.pendampingan) || logSet.has(r.id));
const belum = risiko.filter((r) => belumDidampingi(r.pendampingan) && !logSet.has(r.id));
```

Keduanya memakai definisi saling melengkapi; total `sudah + belum = 326`.

**Peta peringkat:**

```ts
const saw = computeSaw(risiko);
const rankMap = new Map(saw.items.map((i) => [i.keluarga.id, i]));
```

Satu kali hitung SAW, lalu lookup O(1) untuk setiap baris. Ini menghindari perhitungan ulang per keluarga.

**Form hanya jika dipilih:**

```ts
const selected = Number.isFinite(keluargaId) && keluargaId > 0 ? getKeluargaById(keluargaId) : null;
...
{selected && (<Card>...<PendampinganForm ... /></Card>)}
```

Halaman bisa dibuka tanpa form; form muncul setelah “Catat” diklik.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[PendampinganPage] --> B[ambil rows + logs + logSet]
  B --> C[filter risiko]
  C --> D[computeSaw + rankMap]
  D --> E[bagi sudah/belum]
  E --> F[tab + q + pagination]
  B --> G{keluarga dipilih?}
  G -- ya --> H[getKeluargaById + form]
  G -- tidak --> I[tanpa form]
  F --> J[render daftar]
  H --> J
  B --> K[render riwayat]
```

## 8. Hubungan dengan File Lain

Database menyediakan keluarga, log, dan status. SAW menyediakan rank/tier. Form memanggil `actions.ts`, yang menulis ke database dan me-revalidate halaman ini, dashboard, dan laporan. Halaman data/prioritas menautkan ke sini dengan `?keluarga=id`.

## 9. Tips Modifikasi

- **Menambah tab:** ubah array tab dan logika `list`.
- **Filter desa:** tambahkan query dan kondisi filter seperti halaman data.
- **Validasi form:** tambahkan aturan di `actions.ts`, bukan hanya di komponen.
- **Jangan** mengubah definisi `sudah`/`belum` di satu tempat saja; dashboard dan laporan memakai definisi serupa dan harus konsisten.
- **Perhatian:** `selected` tidak dibatasi ke keluarga berisiko; jika ingin mencegah, tambahkan `selected.kategori === "V"`.
