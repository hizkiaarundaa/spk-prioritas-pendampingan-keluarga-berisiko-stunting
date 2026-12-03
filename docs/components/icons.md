# components/icons.tsx

## 1. Ringkasan

Kumpulan **ikon SVG inline** bergaya garis (stroke) dengan ukuran 24×24. Semua ikon memakai `currentColor` sehingga warna mengikuti teks induk, dan `aria-hidden` agar tidak dibacakan pembaca layar (karena biasanya berpasangan dengan label teks).

## 2. Jenis File

- **React Server Component** murni; tidak ada state, hook, atau `"use client"`.
- Hanya berisi fungsi yang mengembalikan `<svg>`.

## 3. Dependensi

**Import dari dalam project:** tidak ada.
**Import dari library luar:** `react` (tipe `SVGProps`).

## 4. Dipakai Oleh

[`components/nav.tsx`](nav.md), [`app/layout.tsx`](../app/layout.md), [`app/page.tsx`](../app/page.md), [`app/data/page.tsx`](../app/data/page.md), [`app/klasifikasi/page.tsx`](../app/klasifikasi/page.md), [`app/prioritas/page.tsx`](../app/prioritas/page.md), [`app/pendampingan/page.tsx`](../app/pendampingan/page.md), [`app/laporan/page.tsx`](../app/laporan/page.md), [`screening-form.tsx`](screening-form.md), [`pendampingan-form.tsx`](pendampingan-form.md), [`bobot-form.tsx`](bobot-form.md).

## 5. Penjelasan Fungsi / Komponen

### `IconProps`
- **Tujuan:** alias `SVGProps<SVGSVGElement>` agar setiap ikon menerima `className`, `style`, dan atribut SVG lain.

### `base(props)`
- **Tujuan:** atribut SVG bersama.
- **Isi:** `viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `strokeWidth={1.8}`, ujung dan sambungan garis membulat, `aria-hidden: true`.
- **Catatan:** `...props` diletakkan **terakhir**, sehingga pemanggil bisa menimpa default (mis. `strokeWidth`).

### Daftar ikon
- `IconDashboard` — empat kotak (grid).
- `IconData` — tabel/lembar data.
- `IconTree` — tiga kotak bercabang (pohon keputusan).
- `IconRank` — diagram batang naik (peringkat).
- `IconClipboard` — papan catatan (pendampingan).
- `IconReport` — dokumen dengan lipatan (laporan).
- `IconShield` — perisai dengan centang (privasi/keamanan).
- `IconSearch` — kaca pembesar.
- `IconDownload` — panah ke bawah ke garis (unduh).
- `IconArrowRight` — panah kanan.
- `IconCheck` — centang.
- `IconAlert` — segitiga peringatan.
- `IconInfo` — lingkaran info.
- `IconChevron` — panah sudut kanan (breadcrumb/navigasi).

## 6. Penjelasan Kode Per Blok

**Fungsi dasar:**

```tsx
function base(props: IconProps) {
  return {
    xmlns: "http://www.w3.org/2000/svg",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    ...props,
  };
}
```

`stroke="currentColor"` membuat ikon otomatis mengikuti `text-emerald-600` atau `text-slate-400` pada elemen induk. `as const` diperlukan agar TypeScript menerima nilai `strokeLinecap` yang sempit.

**Contoh ikon:**

```tsx
export function IconSearch(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}
```

Semua ikon memakai pola sama: sebar `base(props)` lalu gambar bentuk dengan `path`/`rect`/`circle`.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[base props: viewBox, stroke, aria-hidden] --> B[Fungsi ikon]
  B --> C[svg + path/rect/circle]
  C --> D[nav: 6 ikon menu]
  C --> E[layout: IconShield]
  C --> F[halaman: stat, unduh, peringatan]
  C --> G[form: centang, rank]
```

## 8. Hubungan dengan File Lain

`nav.tsx` mengimpor enam ikon untuk menu. Halaman memakai ikon di `PageHeader`, `StatCard`, tombol unduh, dan peringatan. Karena ikon memakai `currentColor`, tidak ada konfigurasi warna tambahan.

## 9. Tips Modifikasi

- **Menambah ikon:** buat fungsi baru dengan `{...base(props)}` dan `viewBox` 24×24 agar konsisten.
- **Mengubah ketebalan:** ubah `strokeWidth` di `base`, atau timpa per ikon lewat props.
- **Ikon dekoratif:** biarkan `aria-hidden`; jika ikon menjadi satu-satunya label tombol, tambahkan `aria-label` di tombol.
- **Jangan** memakai tag HTML seperti `<b>` di dalam SVG; parser dapat merusak seluruh gambar.
