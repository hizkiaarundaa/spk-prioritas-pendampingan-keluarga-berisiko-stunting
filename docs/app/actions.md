# app/actions.ts

## 1. Ringkasan

Berisi dua **Server Action** Next.js: `prediksiAction` untuk skrining keluarga baru memakai C4.5 + Naive Bayes, dan `simpanPendampingan` untuk menyimpan catatan kunjungan ke database. File ini adalah satu-satunya jalur tulis data dari form ke server.

## 2. Jenis File

- **Server Action module** dengan directive `"use server"` di baris pertama.
- Semua ekspor adalah fungsi async yang dapat dipanggil langsung dari `<form action={...}>` di client component.

## 3. Dependensi

**Import dari dalam project:**
- `next/cache` → `revalidatePath` (bawaan Next.js).
- [`lib/db.ts`](../lib/db.md) — `addPendampingan`, `getKeluargaById`.
- [`lib/model.ts`](../lib/model.md) — `getModelBundle`.
- [`lib/c45.ts`](../lib/c45.md) — `predictTree`, tipe `DataRow`.
- [`lib/naivebayes.ts`](../lib/naivebayes.md) — `predictNaiveBayes`.
- [`lib/types.ts`](../lib/types.md) — `FITUR_MODEL`, `pendampinganLabel`.
- [`lib/format.ts`](../lib/format.md) — `maskName`.

**Import dari library luar:** `next/cache` (bagian dari Next.js).

## 4. Dipakai Oleh

- [`components/screening-form.tsx`](../components/screening-form.md) — `prediksiAction`.
- [`components/pendampingan-form.tsx`](../components/pendampingan-form.md) — `simpanPendampingan`.

## 5. Penjelasan Fungsi / Komponen

### `PrediksiState`
- **Tujuan:** bentuk state hasil skrining.
- **Field:** `status` (`idle`/`ok`/`error`), `message?`, `c45?`, `c45Confidence?`, `nb?`, `nbProbability?`, `path?`, `faktorAktif?`.
- **Catatan:** `path` hanya berisi `{feature, value}` tanpa gain ratio.

### `prediksiAction(prev, formData): Promise<PrediksiState>`
- **Tujuan:** memprediksi status risiko dari checkbox form.
- **Langkah:**
  1. Untuk setiap `FITUR_MODEL`, baca `formData.get(key)`. Jika `"on"` → `"V"`, selain itu `"X"`.
  2. Ambil `ModelBundle` (training/cache).
  3. Prediksi C4.5 dan Naive Bayes.
  4. Kembalikan label, confidence, jalur, dan daftar faktor aktif.
- **Contoh input:** centang `jamban` dan `bukanKb` → `{ jamban:"V", bukanKb:"V", ... }` → C4.5 `"V"`, confidence 1, path `[jamban=V]`.
- **Edge case:** tidak ada checkbox dicentang → semua `"X"`, model tetap memprediksi (biasanya `"X"`).
- **Catatan:** `prev` tidak dipakai; signature mengikuti `useActionState`.

### `PendampinganState`
- **Tujuan:** state hasil simpan: `status` dan `message`.

### `simpanPendampingan(prev, formData): Promise<PendampinganState>`
- **Tujuan:** memvalidasi dan menyimpan catatan pendampingan.
- **Langkah:**
  1. Ambil `keluargaId`, `tanggal`, `jenis`, `petugas`, `catatan` dari form.
  2. Cek keluarga ada di database; jika tidak → error.
  3. Validasi tanggal, jenis, dan petugas wajib; jika kosong → error spesifik.
  4. `addPendampingan(...)`.
  5. `revalidatePath("/pendampingan")`, `"/"`, `"/laporan"`.
  6. Kembalikan pesan sukses dengan nama yang disamarkan.
- **Contoh sukses:** `"Pendampingan untuk keluarga D*** R*** berhasil dicatat (Fasilitasi KIE)."`
- **Edge case:** `keluargaId` bukan angka → `getKeluargaById(NaN)` → `null` → error “Keluarga tidak ditemukan.”
- **Catatan:** pesan selalu memakai `maskName`, bahkan saat halaman sedang mode nama asli.

## 6. Penjelasan Kode Per Blok

**Konversi checkbox menjadi fitur:**

```ts
const row: DataRow = {};
for (const fitur of FITUR_MODEL) {
  row[fitur.key] = formData.get(fitur.key) === "on" ? "V" : "X";
}
```

Checkbox HTML hanya mengirim nilai jika dicentang. Semua fitur yang tidak dicentang diisi `"X"`, sehingga model selalu menerima 10 fitur lengkap.

**Validasi berlapis:**

```ts
const keluarga = getKeluargaById(keluargaId);
if (!keluarga) return { status: "error", message: "Keluarga tidak ditemukan." };
if (!tanggal) return { status: "error", message: "Tanggal pendampingan wajib diisi." };
if (!jenis) return { status: "error", message: "Jenis pendampingan wajib dipilih." };
if (!petugas) return { status: "error", message: "Nama petugas wajib diisi." };
```

Validasi dilakukan di server, bukan hanya atribut `required` di HTML, sehingga tetap aman jika request dikirim langsung.

**Revalidasi halaman:**

```ts
revalidatePath("/pendampingan");
revalidatePath("/");
revalidatePath("/laporan");
```

Dashboard, daftar pendampingan, dan laporan menampilkan counter yang berubah setelah catatan baru; ketiganya perlu di-refresh.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[prediksiAction] --> B[baca 10 checkbox]
  B --> C[getModelBundle]
  C --> D[predictTree + predictNaiveBayes]
  D --> E[PrediksiState]

  F[simpanPendampingan] --> G[ambil field]
  G --> H{keluarga ada?}
  H -- tidak --> E1[error]
  H -- ya --> I{tanggal/jenis/petugas lengkap?}
  I -- tidak --> E1
  I -- ya --> J[addPendampingan]
  J --> K[revalidate 3 path]
  K --> L[sukses]
```

## 8. Hubungan dengan File Lain

`ScreeningForm` memanggil `prediksiAction` lewat `useActionState` dan menampilkan `state.c45`, `state.nb`, `state.path`, `state.faktorAktif`. `PendampinganForm` memanggil `simpanPendampingan` dan menampilkan pesan. Aksi menulis ke `lib/db`, memakai model dari `lib/model`, dan setelah sukses memicu render ulang halaman.

## 9. Tips Modifikasi

- **Menambah field skrining:** tambahkan ke `FITUR_MODEL`; form otomatis mengirim, aksi otomatis membaca.
- **Validasi tanggal masa depan:** tambahkan pengecekan `new Date(tanggal) > new Date()`.
- **Pesan nama asli:** jika ingin mengikuti mode `real`, teruskan flag dari form; saat ini pesan selalu disamarkan.
- **Jangan** menghapus `revalidatePath`, atau counter “belum didampingi” akan terlihat tidak berubah sampai refresh manual.
- **Keamanan:** belum ada autentikasi; siapa pun dapat memanggil aksi ini. Untuk produksi, tambahkan sesi dan otorisasi peran.
