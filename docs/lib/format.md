# lib/format.ts

## 1. Ringkasan

Kumpulan helper **format angka, persen, tanggal, dan penyamaran identitas**. File ini memastikan tampilan konsisten berbahasa Indonesia (koma desimal, tanggal panjang) dan menjadi lapisan privasi utama karena nama/KKI disamarkan di hampir semua halaman.

## 2. Jenis File

- **Utility murni** TypeScript.
- Tidak memakai directive; aman di server dan client.

## 3. Dependensi

**Import dari dalam project:** tidak ada.
**Import dari library luar:** tidak ada (memakai `Intl` bawaan).

## 4. Dipakai Oleh

Hampir semua halaman (`app/page`, `data`, `klasifikasi`, `prioritas`, `pendampingan`, `laporan`), `app/actions.ts`, kedua route ekspor, dan beberapa komponen.

## 5. Penjelasan Fungsi / Komponen

### `nf = new Intl.NumberFormat("id-ID")`
- **Tujuan:** format ribuan gaya Indonesia (`949` → `949`, `1234` → `1.234`).
- **Catatan:** dipakai untuk jumlah keluarga, RT, dan counter.

### `persen(n, d, digits = 1): string`
- **Tujuan:** menghitung persentase dengan aman.
- **Rumus:** `(n/d) × 100`, dibulatkan `digits`, desimal diganti koma.
- **Edge case:** `d = 0` → `"0%"` (bukan `NaN%`).
- **Contoh:** `persen(326, 949)` → `"34,4%"`.

### `desimal(n, digits = 3): string`
- **Tujuan:** format angka desimal dengan koma.
- **Contoh:** `desimal(0.6993534)` → `"0,699"`.

### `tanggalIndo(iso): string`
- **Tujuan:** mengubah `YYYY-MM-DD` menjadi tanggal panjang Indonesia.
- **Cara kerja:** jika panjang 10, tambahkan `T00:00:00` agar tidak bergeser zona waktu; lalu `toLocaleDateString("id-ID", { day:"numeric", month:"long", year:"numeric" })`.
- **Contoh:** `"2025-03-14"` → `"14 Maret 2025"`.
- **Edge case:** string kosong → `"-"`; tanggal invalid → string asli.

### `maskName(name): string`
- **Tujuan:** menyamarkan nama menjadi inisial + `***` per kata.
- **Contoh:** `"DEDY REWUR"` → `"D*** R***"`.
- **Catatan:** nama satu kata tetap menjadi `"D***"`; spasi berlebih diabaikan.
- **Batas:** bukan anonim kuat karena panjang kata dan inisial masih terlihat.

### `maskKKI(kki): string`
- **Tujuan:** menyamarkan nomor KK.
- **Aturan:** jika ≤ 9 digit setelah spasi dihapus → `"••••••"`; jika lebih → 6 karakter awal + `••••••` + 3 karakter akhir.
- **Contoh:** `"71100520020100001007008"` → `"711005••••••008"`.
- **Catatan:** spasi asli hilang pada output.

### `inisial(name): string`
- **Tujuan:** mengambil maksimal dua inisial huruf depan.
- **Contoh:** `"Dedy Rewur"` → `"DR"`.
- **Catatan:** saat ini belum dipakai di halaman mana pun; tersedia untuk kebutuhan avatar/ringkasan.

## 6. Penjelasan Kode Per Blok

**Persentase aman:**

```ts
export function persen(n: number, d: number, digits = 1): string {
  if (!d) return "0%";
  return `${((n / d) * 100).toFixed(digits).replace(".", ",")}%`;
}
```

Guard `if (!d)` menangani `0` dan `NaN`; `replace` hanya mengganti titik desimal pertama, cukup untuk satu titik.

**Penyamaran nama:**

```ts
return name
  .split(/\s+/)
  .filter(Boolean)
  .map((w) => `${w[0]}***`)
  .join(" ");
```

Nama dipecah per spasi, kata kosong dibuang, lalu setiap kata diganti huruf pertama + `***`.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart LR
  A[angka / ISO / nama] --> B{Jenis helper}
  B -- angka --> C[persen / desimal / nf]
  B -- tanggal --> D[tanggalIndo]
  B -- identitas --> E[maskName / maskKKI / inisial]
  C --> F[string siap tampil]
  D --> F
  E --> F
```

## 8. Hubungan dengan File Lain

Halaman data memakai `maskName`/`maskKKI` dan tombol `?real=1` untuk menampilkan asli. `actions.ts` memakai `maskName` pada pesan sukses. Route ekspor memakai `real` untuk memilih nama asli atau samaran. `laporan` memakai `persen` dan `nf`.

## 9. Tips Modifikasi

- **Ingin anonim lebih kuat:** ubah `maskName` menjadi inisial saja (`D. R.`) atau kode acak; pastikan halaman `?real=1` tetap terkontrol.
- **Format tanggal:** ubah locale/opsi di `tanggalIndo`. Data disimpan tetap ISO di database.
- **Jangan** memakai `maskKKI` untuk data < 9 digit tanpa memahami fallback `"••••••"`.
- **Peringatan privasi:** `?real=1` tidak memiliki autentikasi; siapa pun yang tahu URL dapat melihat nama asli. Ini keterbatasan prototipe, bukan fitur produksi.
