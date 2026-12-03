# components/pendampingan-form.tsx

## 1. Ringkasan

Form **pencatatan kunjungan pendampingan**. Menampilkan ringkasan keluarga sasaran (nama, wilayah, faktor, rekomendasi) di kiri dan form tanggal/jenis/petugas/catatan di kanan. Submit memanggil server action `simpanPendampingan` dan menampilkan pesan sukses atau error.

## 2. Jenis File

- **Client Component** (`"use client"`) karena memakai `useActionState`.
- Menerima data keluarga sebagai props dari server component.

## 3. Dependensi

**Import dari dalam project:**
- [`app/actions.ts`](../app/actions.md) — `simpanPendampingan`, tipe `PendampinganState`.
- [`lib/types.ts`](../lib/types.md) — `PENDAMPINGAN_LABEL`.
- [`components/ui.tsx`](ui.md) — `Badge`.
- [`components/icons.tsx`](icons.md) — `IconCheck`.

**Import dari library luar:** `react` (`useActionState`).

## 4. Dipakai Oleh

[`app/pendampingan/page.tsx`](../app/pendampingan/page.md).

## 5. Penjelasan Fungsi / Komponen

### `initial`
- **Tujuan:** state awal `{ status: "idle" }`.

### `PendampinganForm({ keluargaId, nama, wilayah, faktor, rekomendasi })`
- **Props:**
  - `keluargaId` — dikirim sebagai hidden input.
  - `nama` — sudah disamarkan/dipilih sesuai mode `real` oleh halaman.
  - `wilayah` — desa + RT/dusun.
  - `faktor` — array label faktor aktif.
  - `rekomendasi` — teks program yang disarankan.
- **State:** `[state, action, pending]`.
- **Tanggal default:** `new Date().toISOString().slice(0, 10)` (UTC, format `YYYY-MM-DD`).
- **Field:**
  - `tanggal` (date, required).
  - `jenis` (select, required, default `"1"`), berisi semua `PENDAMPINGAN_LABEL` **kecuali kode `"8"`** (Tidak ada).
  - `petugas` (text, required).
  - `catatan` (textarea, opsional, 3 baris).
- **Tombol:** “Simpan pendampingan” / “Menyimpan…” dengan ikon centang.
- **Pesan:** hijau jika `ok`, rose jika `error`.

## 6. Penjelasan Kode Per Blok

**Hidden id keluarga:**

```tsx
<input type="hidden" name="keluargaId" value={keluargaId} />
```

Nilai ini dibaca `simpanPendampingan` untuk memastikan keluarga benar-benar ada sebelum menyimpan.

**Filter opsi jenis:**

```tsx
{Object.entries(PENDAMPINGAN_LABEL)
  .filter(([kode]) => kode !== "8")
  .map(([kode, label]) => (
    <option key={kode} value={kode}>{label}</option>
  ))}
```

Kode `"8"` berarti “Tidak ada pendampingan”, sehingga tidak masuk akal sebagai pilihan saat mencatat kunjungan. `Object.entries` mempertahankan urutan definisi.

**Pesan status:**

```tsx
{state.status === "ok" && <p className="... text-emerald-700">{state.message}</p>}
{state.status === "error" && <p className="... text-rose-600">{state.message}</p>}
```

Pesan berasal dari server action, termasuk nama yang sudah disamarkan.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[Props keluarga] --> B[render ringkasan + form]
  B --> C[isi tanggal/jenis/petugas]
  C --> D[submit simpanPendampingan]
  D --> E[state ok/error]
  E -- ok --> F[pesan hijau + revalidate]
  E -- error --> G[pesan rose]
```

## 8. Hubungan dengan File Lain

Halaman pendampingan memilih keluarga lewat query `?keluarga=id`, lalu merender form ini. Server action menulis ke `lib/db.ts` dan me-revalidate `/pendampingan`, `/`, dan `/laporan`. `PENDAMPINGAN_LABEL` menentukan opsi jenis.

## 9. Tips Modifikasi

- **Menambah jenis:** tambahkan kode baru di `PENDAMPINGAN_LABEL`; opsi otomatis muncul kecuali kode `"8"`.
- **Tanggal default lokal:** `toISOString()` memakai UTC; untuk menghindari selisih hari di WITA, gunakan tanggal lokal.
- **Validasi tambahan:** lakukan di `actions.ts` (mis. tidak boleh tanggal masa depan), bukan hanya di HTML.
- **Jangan** menghapus `required` tanpa menggantinya dengan validasi server; keduanya berlapis.
