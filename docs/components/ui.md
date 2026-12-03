# components/ui.tsx

## 1. Ringkasan

Kumpulan **komponen UI dasar** yang dipakai ulang di semua halaman: badge, kartu, header seksi, kartu statistik, bar proporsi, header halaman, chip faktor risiko, badge kategori, badge prioritas, dan empty state. Tujuannya agar tampilan konsisten tanpa mengulang class Tailwind di setiap halaman.

## 2. Jenis File

- **React Server Component** (tidak ada `"use client"`); semua komponen hanya menerima props dan merender markup.
- Tidak menyimpan state dan tidak memakai event handler, sehingga aman dirender di server.

## 3. Dependensi

**Import dari dalam project:**
- [`lib/types.ts`](../lib/types.md) — tipe `Keluarga`.
- [`lib/rule.ts`](../lib/rule.md) — `faktorAktif`.

**Import dari library luar:** `react` (tipe `ReactNode`).

## 4. Dipakai Oleh

Hampir semua halaman: [`app/page.tsx`](../app/page.md), [`app/data/page.tsx`](../app/data/page.md), [`app/klasifikasi/page.tsx`](../app/klasifikasi/page.md), [`app/prioritas/page.tsx`](../app/prioritas/page.md), [`app/pendampingan/page.tsx`](../app/pendampingan/page.md), [`app/laporan/page.tsx`](../app/laporan/page.md). Juga [`screening-form.tsx`](screening-form.md) dan [`pendampingan-form.tsx`](pendampingan-form.md).

## 5. Penjelasan Fungsi / Komponen

### `Tone`
- **Tujuan:** membatasi pilihan warna menjadi enam: `emerald`, `rose`, `amber`, `sky`, `slate`, `violet`.
- **Catatan:** tipe ini menjaga agar `toneBadge[tone]` selalu punya nilai.

### `toneBadge`
- **Tujuan:** peta `Tone` → class Tailwind untuk latar, teks, dan ring.
- **Contoh:** `emerald` → `bg-emerald-50 text-emerald-700 ring-emerald-600/20`.

### `Badge({ children, tone, className })`
- **Tujuan:** label kecil berbentuk pil.
- **Props:** `children` (isi), `tone` (default `slate`), `className` (tambahan).
- **Return:** `<span>` dengan `inline-flex`, `rounded-full`, `ring-1`.

### `Card({ children, className })`
- **Tujuan:** wadah putih membulat dengan border dan bayangan.
- **Catatan:** padding **tidak** diset di sini; pemanggil menambahkan `p-4`/`p-5` lewat `className`, sehingga kartu bisa berisi header + tabel tanpa padding ganda.

### `SectionHeader({ title, description, action })`
- **Tujuan:** judul seksi dengan garis bawah dan slot aksi di kanan.
- **Contoh pemakaian:** judul “Sebaran risiko per desa” dengan tombol “Lihat semua”.

### `StatCard({ label, value, unit, note, tone, icon })`
- **Tujuan:** kartu KPI besar.
- **Isi:** garis warna di kiri (`absolute inset-y-0 left-0 w-1`), label kecil, angka `text-3xl`, unit opsional, catatan, dan ikon opsional.
- **Contoh:** label “Keluarga berisiko”, value `326`, unit “dari 949”, tone `rose`.

### `Bar({ value, max, tone, height })`
- **Tujuan:** bar proporsi sederhana.
- **Rumus lebar:** `min(100, value / max × 100)%`; jika `max = 0` → `0%`.
- **Catatan:** `height` default `h-2`; halaman laporan memakai `h-1.5` agar lebih ramping.

### `PageHeader({ eyebrow, title, description, children })`
- **Tujuan:** header halaman dengan label kecil hijau, judul, deskripsi, dan slot tombol.
- **Catatan:** `children` dirender dalam `flex flex-wrap gap-2`, cocok untuk beberapa tombol.

### `FactorChips({ keluarga, max })`
- **Tujuan:** menampilkan maksimal `max` faktor aktif sebagai badge rose, sisanya `+N`.
- **Sumber:** `faktorAktif(keluarga)` dari `lib/rule.ts`.
- **Edge case:** tidak ada faktor → teks “Tidak ada faktor”.

### `KategoriBadge({ kategori })`
- **Tujuan:** `V` → badge rose “Berisiko”; selain itu badge emerald “Tidak berisiko”.

### `PrioritasBadge({ tier })`
- **Tujuan:** warna badge berdasarkan kelas SAW: Tinggi rose, Sedang amber, Rendah sky.

### `EmptyState({ title, description })`
- **Tujuan:** tampilan kosong dengan ikon kaca pembesar.
- **Dipakai:** tabel tanpa hasil, riwayat pendampingan kosong, filter tanpa kecocokan.

## 6. Penjelasan Kode Per Blok

**Perhitungan lebar bar:**

```tsx
const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
return (
  <div className={`w-full overflow-hidden rounded-full bg-slate-100 ${height}`}>
    <div className={`h-full rounded-full ${colors[tone]}`} style={{ width: `${pct}%` }} />
  </div>
);
```

`Math.min(100, ...)` mencegah bar melewati wadah jika `value > max`. Gaya lebar harus inline karena nilainya dinamis; class Tailwind tidak bisa menyusun persentase runtime.

**Chip faktor dengan sisa:**

```tsx
{faktor.slice(0, max).map((f) => (
  <Badge key={f.key} tone="rose">{f.pendek}</Badge>
))}
{faktor.length > max && <Badge tone="slate">+{faktor.length - max}</Badge>}
```

Hanya `max` faktor pertama yang ditampilkan; sisanya diringkas menjadi `+N` agar tabel tetap rapi.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[Props] --> B{Jenis komponen}
  B -- Badge/Card --> C[render markup + class tone]
  B -- StatCard --> D[garis warna + label + nilai]
  B -- Bar --> E[hitung persen, batasi 100]
  B -- FactorChips --> F[faktorAktif → badge / +N]
  B -- EmptyState --> G[ikon + pesan]
```

## 8. Hubungan dengan File Lain

`FactorChips` bergantung pada `faktorAktif` di `lib/rule.ts`; jika aturan faktor berubah, chip ikut berubah. Halaman memakai `StatCard` untuk KPI, `Bar` untuk proporsi, dan `Badge` untuk status. Mengubah `Tone` akan memaksa semua pemanggil menyesuaikan nilai `tone`.

## 9. Tips Modifikasi

- **Menambah warna:** tambahkan ke `Tone`, `toneBadge`, `StatCard.bar`, dan `Bar.colors`; keempatnya harus sinkron.
- **Mengubah padding kartu:** lakukan di pemanggil (`className`), bukan di `Card`, agar tabel tetap bisa menempel ke tepi.
- **Aksesibilitas:** `Badge` saat ini hanya teks; untuk status penting, tambahkan `aria-label` di pemanggil.
- **Jangan** menambahkan hook/state di file ini tanpa `"use client"`; akan merusak render server.
