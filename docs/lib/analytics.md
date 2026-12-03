# lib/analytics.ts

## 1. Ringkasan

Kumpulan fungsi agregasi untuk **dashboard dan laporan**: rekap per desa, prevalensi faktor risiko, distribusi jenis pendampingan, rekomendasi program per desa, dan rekap per RT/dusun. Semua fungsi menerima array `Keluarga` dan mengembalikan data siap tampil.

## 2. Jenis File

- **Utility agregasi** TypeScript murni.
- Tidak memakai directive; dapat dipakai di server component.

## 3. Dependensi

**Import dari dalam project:**
- [`lib/types.ts`](types.md) — `Keluarga`, `belumDidampingi`, `pendampinganLabel`.
- [`lib/rule.ts`](rule.md) — `programUntukFaktor`.

**Import dari library luar:** tidak ada.

## 4. Dipakai Oleh

- [`app/page.tsx`](../app/page.md) — rekap desa dan prevalensi.
- [`app/laporan/page.tsx`](../app/laporan/page.md) — seluruh laporan.

## 5. Penjelasan Fungsi / Komponen

### `sudahDidampingi(k, logSet): boolean`
- **Tujuan:** status pendampingan gabungan.
- **Aturan:** `true` jika kolom `pendampingan` tidak kosong/bukan `"8"` **atau** `logSet` berisi id keluarga.
- **Catatan:** `logSet` berasal dari catatan baru di tabel `pendampingan`.

### `RekapDesa` dan `rekapPerDesa(rows, logSet): RekapDesa[]`
- **Tujuan:** ringkasan per desa.
- **Field:** `total`, `berisiko`, `belum`, `rt`, `persenRisiko`, `persenBelum`.
- **Cara kerja:** kelompokkan per `desa`, hitung keluarga berisiko (`kategori === "V"`), hitung yang belum didampingi, hitung RT unik dengan kunci `rt|dusun`.
- **Return:** diurutkan dari jumlah berisiko terbanyak.
- **Contoh:** Tutuyan 440 total, 185 berisiko, 12 RT.
- **Edge case:** desa tanpa keluarga berisiko → `persenBelum = 0`.

### `FAKTOR_LIST`
- **Tujuan:** urutan tampilan tujuh faktor pada laporan.
- **Urutan:** jamban, non-KB, tua, banyak, air, muda, dekat.
- **Catatan:** berbeda urutan dari `FAKTOR_PENAPISAN`, tetapi key sama.

### `prevalensiFaktor(rows)`
- **Tujuan:** menghitung jumlah dan persentase keluarga yang memenuhi tiap faktor.
- **Return:** array `{ key, label, count, persen }`, diurutkan dari count terbesar.
- **Contoh pada 949 keluarga:** jamban 258 (27,2%), non-KB 248 (26,1%), tua 182, banyak 182, air 23, muda 11, dekat 5.
- **Catatan:** persentase memakai seluruh `rows` yang diberikan; dashboard memanggil dengan semua 949, bukan hanya 326.

### `distribusiPendampingan(rows)`
- **Tujuan:** menghitung jumlah keluarga per label pendampingan.
- **Cara kerja:** petakan setiap `pendampingan` melalui `pendampinganLabel`, hitung, urutkan menurun.
- **Return:** `{ label, count }[]`.
- **Catatan:** kode gabungan (`"1,3"`) dihitung sebagai satu label gabungan, bukan dipecah.

### `programPerDesa(rows)`
- **Tujuan:** menentukan faktor dominan dan rekomendasi program per desa.
- **Cara kerja:** untuk setiap desa, ambil keluarga berisiko, hitung tiap faktor, pilih count tertinggi (seri → faktor lebih awal di `FAKTOR_LIST`), lalu `programUntukFaktor`.
- **Return:** `{ desa, faktor, jumlah, program }[]`, urut jumlah menurun.
- **Edge case:** desa tanpa keluarga berisiko dilewati.

### `rekapPerRt(rows)`
- **Tujuan:** agregasi per RT/dusun.
- **Cara kerja:** kunci `${desa}|${rt}|${dusun}`; hitung total dan berisiko.
- **Return:** diurutkan berisiko terbanyak, lalu total.
- **Catatan:** satu desa bisa punya beberapa dusun dengan nama RT sama; kunci gabungan mencegah penggabungan yang salah.

## 6. Penjelasan Kode Per Blok

**Hitung RT unik:**

```ts
const rt = new Set(list.map((r) => `${r.rt}|${r.dusun}`)).size;
```

Menggunakan `rt` saja bisa salah karena nama RT berulang antar dusun. Kombinasi `rt|dusun` membuat hitungan unik per wilayah.

**Faktor dominan:**

```ts
for (const f of FAKTOR_LIST) {
  const c = list.filter((r) => r[f.key as keyof Keluarga] === "V").length;
  if (c > topCount) { topCount = c; topKey = f.key; }
}
```

Pemilihan memakai `>` sehingga faktor pertama menang saat seri. Ini membuat hasil deterministik.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[rows + logSet] --> B[rekapPerDesa]
  A --> C[prevalensiFaktor]
  A --> D[distribusiPendampingan]
  A --> E[programPerDesa]
  A --> F[rekapPerRt]
  B --> G[daftar RekapDesa]
  C --> H[prevalensi]
  D --> I[distribusi]
  E --> J[rekomendasi]
  F --> K[rekap RT]
```

## 8. Hubungan dengan File Lain

Dashboard memakai `rekapPerDesa` dan `prevalensiFaktor`. Laporan memakai kelima fungsi. `programUntukFaktor` dari `rule.ts` menentukan teks rekomendasi. `belumDidampingi` dari `types.ts` menentukan status.

## 9. Tips Modifikasi

- **Menambah metrik desa:** tambahkan field di `RekapDesa` dan hitung di mapper; halaman laporan perlu menampilkan kolom baru.
- **Mengubah urutan faktor:** ubah `FAKTOR_LIST`; ini juga memengaruhi faktor dominan saat seri.
- **Perhitungan persen:** saat ini memakai seluruh rows; jika ingin persen hanya keluarga berisiko, filter dulu sebelum memanggil.
- **Jangan** mengubah kunci `rt|dusun` tanpa memeriksa data, karena dapat menggabungkan wilayah yang berbeda.
