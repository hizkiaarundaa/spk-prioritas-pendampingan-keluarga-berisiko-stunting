# app/layout.tsx

## 1. Ringkasan

**Root layout** Next.js App Router. File ini membungkus semua halaman dengan `<html lang="id">`, sidebar desktop, header, navigasi mobile, area konten, dan footer. Ia juga menetapkan metadata judul/deskripsi serta menyembunyikan elemen navigasi saat halaman dicetak.

## 2. Jenis File

- **Server Component** (default App Router; tidak ada `"use client"`).
- Menerima `children` dari halaman.

## 3. Dependensi

**Import dari dalam project:**
- `./globals.css` — Tailwind dan style global.
- [`components/nav.tsx`](../components/nav.md) — `SidebarNav`, `MobileNav`.
- [`components/icons.tsx`](../components/icons.md) — `IconShield`.

**Import dari library luar:** `next` (`Metadata`).

## 4. Dipakai Oleh

Next.js memakai file ini otomatis untuk seluruh route di `app/`. Tidak diimpor manual.

## 5. Penjelasan Fungsi / Komponen

### `metadata`
- **Tujuan:** judul tab dan deskripsi SEO.
- **Isi:** `"SIPENTING — Prioritas Pendampingan Stunting"` dan deskripsi metode SAW + C4.5.

### `RootLayout({ children })`
- **Tujuan:** menyusun kerangka UI.
- **Struktur:**
  1. `<html lang="id" suppressHydrationWarning>`.
  2. `<body>` dengan background slate dan font antialiased.
  3. Sidebar kiri `w-64`, sticky, hanya tampil `lg` ke atas, disembunyikan saat print.
  4. Header sticky berisi eyebrow, judul, badge “SAW + C4.5” dan “949 keluarga · 4 desa”, serta `MobileNav`.
  5. `<main>` maksimal 1440px, padding responsif, `print:p-0`.
  6. Footer kecil, disembunyikan saat print.
- **Catatan:** angka 949 dan “4 desa” ditulis statis, bukan dari database.

## 6. Penjelasan Kode Per Blok

**Sidebar dan print:**

```tsx
<aside className="hidden w-64 shrink-0 flex-col bg-slate-900 px-4 py-5 lg:sticky lg:top-0 lg:flex lg:h-screen print:hidden">
```

`hidden` + `lg:flex` membuat sidebar hanya muncul di layar lebar. `print:hidden` memastikan laporan bersih saat dicetak.

**Konten utama:**

```tsx
<main className="mx-auto w-full max-w-[1440px] px-4 py-6 lg:px-8 lg:py-8 print:max-w-none print:p-0">
  {children}
</main>
```

Halaman laporan memakai `print-full` untuk meniadakan batas ini saat mencetak.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[RootLayout] --> B[html lang=id]
  B --> C[body]
  C --> D[Sidebar desktop]
  C --> E[Header + MobileNav]
  C --> F[main children]
  C --> G[Footer]
```

## 8. Hubungan dengan File Lain

`SidebarNav`/`MobileNav` memakai `usePathname` untuk menandai menu aktif. Setiap `app/*/page.tsx` dirender di dalam `main`. `globals.css` menyediakan class `print:hidden`, `print-full`, dan `table-scroll`.

## 9. Tips Modifikasi

- **Menambah menu:** ubah `items` di `components/nav.tsx`, bukan di layout.
- **Angka statis:** ganti “949 keluarga · 4 desa” dengan data dinamis jika ingin selalu akurat; layout adalah server component sehingga bisa memanggil `getAllKeluarga`, tetapi akan menambah query di setiap halaman.
- **Tema:** warna sidebar/header diatur Tailwind di file ini.
- **Print:** jangan menghapus `print:hidden` pada sidebar/header/footer, atau PDF akan memuat navigasi.
