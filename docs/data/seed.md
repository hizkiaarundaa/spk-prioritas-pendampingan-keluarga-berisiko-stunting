# data/seed.json

## 1. Ringkasan

Data awal **949 keluarga** dari empat desa yang menjadi sumber seluruh aplikasi. Saat database kosong, [`lib/db.ts`](../lib/db.md) membaca file ini dan memasukkannya ke SQLite dalam satu transaksi. File ini juga menjadi bukti bahwa model C4.5 dan aturan BKKBN diuji pada data mitra nyata (nama sudah disamarkan pada tampilan).

## 2. Jenis File

- **Data seed** (JSON array of object).
- Bukan kode; tidak dieksekusi, hanya dibaca saat seeding.
- Diimpor dengan `resolveJsonModule` (lihat [`tsconfig.json`](../root/tsconfig.json.md)).

## 3. Dependensi

**Import dari dalam project:** tidak ada.
**Import dari library luar:** tidak ada.
**Dibaca oleh:** [`lib/db.ts`](../lib/db.md) melalui `import seedData from "@/data/seed.json"` (alias `@/` menunjuk root `sipenting/`).

## 4. Dipakai Oleh

Hanya `lib/db.ts` saat `createDb()` menemukan tabel `keluarga` kosong.

## 5. Penjelasan Struktur

Setiap objek memiliki 22 field:

| Field | Tipe | Arti |
|---|---|---|
| `id` | number | kunci utama 1–949 |
| `desa` | string | Bangunan Wuwuk, Kotabunan, Motongkad, Tutuyan |
| `rt` | string | `RT I` … `RT X` |
| `dusun` | string | nama dusun |
| `no` | number | nomor urut dalam RT |
| `kki` | string | nomor Kartu Keluarga (string agar nol di depan aman) |
| `kepala` | string | nama kepala keluarga |
| `istri` | string | nama istri (bisa kosong) |
| `anak023` | `V`/`X` | ada anak 0–23 bulan |
| `anak2459` | `V`/`X` | ada anak 24–59 bulan |
| `pus` | `V`/`X` | pasangan usia subur |
| `pusHamil` | `V`/`X` | PUS sedang hamil |
| `air` | `V`/`X` | sumber air tidak layak |
| `jamban` | `V`/`X` | tidak punya jamban layak |
| `muda` | `V`/`X` | usia ibu terlalu muda |
| `tua` | `V`/`X` | usia ibu terlalu tua |
| `dekat` | `V`/`X` | jarak kelahiran terlalu dekat |
| `banyak` | `V`/`X` | anak terlalu banyak |
| `bukanKb` | `V`/`X` | bukan peserta KB modern |
| `kategori` | `V`/`X` | label mitra: berisiko / tidak |
| `peringkat` | string | peringkat kesejahteraan `0`–`4` |
| `pendampingan` | string | kode intervensi yang sudah diterima (`""`/`"8"` = belum) |

**Catatan:** nilai `V` berarti “ya/terpenuhi” dan `X` berarti “tidak”. Tidak ada nilai `null`; kolom kosong memakai string kosong.

## 6. Penjelasan Data Per Blok

**Sebaran desa:**

| Desa | Total | Berisiko | Persen |
|---|---:|---:|---:|
| Tutuyan | 440 | 185 | 42,0% |
| Kotabunan | 265 | 85 | 32,1% |
| Motongkad | 130 | 44 | 33,8% |
| Bangunan Wuwuk | 114 | 12 | 10,5% |
| **Total** | **949** | **326** | **34,4%** |

**Sebaran label:** 326 `V` dan 623 `X`. Ada **40 kombinasi unik** desa + RT + dusun.

**Prevalensi faktor (dari 949):** jamban 258, bukanKb 248, tua 182, banyak 182, air 23, muda 11, dekat 5. Jumlah faktor per keluarga: 1 faktor 130, 2 faktor 157, 3 faktor 36, 4 faktor 3.

**Sasaran pada keluarga berisiko:** baduta 24, balita 59, hamil 2.

**Peringkat kesejahteraan:** `0` 327, `1` 21, `2` 559, `3` 19, `4` 23. Nilai `0` berarti belum teridentifikasi dan diperlakukan sebagai `1` oleh SAW.

**Pendampingan:** 700 keluarga belum menerima intervensi (kolom kosong/`"8"`); 249 sudah.

**Anomali:** 4 keluarga yang labelnya tidak cocok dengan `aturanBkkbn` (lihat [`lib/rule.ts`](../lib/rule.md)). Keluarga ini ditampilkan di halaman klasifikasi sebagai kandidat override manual.

Contoh satu baris:

```json
{
  "id": 1,
  "desa": "Bangunan Wuwuk",
  "rt": "RT I",
  "dusun": "DUSUN I",
  "no": 2,
  "kki": "71100520020100 001007008",
  "kepala": "DEDY REWUR",
  "istri": "RIFKA KALANGI",
  "anak023": "X",
  "anak2459": "X",
  "pus": "V",
  "pusHamil": "X",
  "air": "X",
  "jamban": "X",
  "muda": "X",
  "tua": "X",
  "dekat": "X",
  "banyak": "X",
  "bukanKb": "X",
  "kategori": "X",
  "peringkat": "1",
  "pendampingan": "1"
}
```

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[createDb] --> B{tabel keluarga kosong?}
  B -- tidak --> Z[lewati]
  B -- ya --> C[import seed.json]
  C --> D[BEGIN]
  D --> E[insert 949 baris]
  E --> F{error?}
  F -- ya --> G[ROLLBACK]
  F -- tidak --> H[COMMIT]
```

## 8. Hubungan dengan File Lain

`lib/db.ts` memetakan setiap field ke kolom tabel. `lib/types.ts` mendefinisikan tipe `Keluarga` yang bentuknya sama. `lib/model.ts` mengubah 10 field menjadi fitur C4.5. `lib/rule.ts` memakai tujuh faktor untuk aturan BKKBN. `lib/saw.ts` memakai faktor, sasaran, dan peringkat.

## 9. Tips Modifikasi

- **Menambah keluarga:** tambahkan objek dengan `id` unik dan semua field; hapus database agar seed dimuat ulang.
- **Mengganti data:** ganti file ini, lalu hapus `data/sipenting.db*`; jangan mengedit database langsung karena akan tertimpa saat reset.
- **Menjaga privasi:** file ini berisi nama asli. Jangan unggah ke repositori publik tanpa izin mitra; pertimbangkan versi tersamarkan.
- **Validasi:** pastikan setiap field `V`/`X` konsisten; nilai lain akan diperlakukan sebagai “tidak” oleh sebagian besar logika.
- **Jangan** mengubah `id` setelah ada catatan pendampingan, karena relasi memakai `keluargaId`.
