# components/nav.tsx

## 1. Ringkasan

Navigasi aplikasi dalam dua varian: **SidebarNav** untuk layar desktop (sidebar gelap di kiri) dan **MobileNav** untuk layar kecil (bar horizontal yang bisa digeser). Keduanya menyorot menu aktif berdasarkan URL saat ini.

## 2. Jenis File

- **Client Component** dengan directive `"use client"` karena memakai hook `usePathname`.
- Tidak mengambil data; hanya membaca path dan merender tautan.

## 3. Dependensi

**Import dari dalam project:** [`components/icons.tsx`](icons.md) — enam ikon menu.
**Import dari library luar:** `next/link` (`Link`), `next/navigation` (`usePathname`).

## 4. Dipakai Oleh

[`app/layout.tsx`](../app/layout.md) — `SidebarNav` di `<aside>` dan `MobileNav` di header.

## 5. Penjelasan Fungsi / Komponen

### `items`
- **Tujuan:** daftar menu tunggal sebagai sumber kebenaran.
- **Isi (urut):** `/` Dashboard, `/data` Data Keluarga, `/klasifikasi` Klasifikasi C4.5, `/prioritas` Prioritas SAW, `/pendampingan` Pendampingan, `/laporan` Laporan.
- **Field:** `href`, `label`, `icon` (komponen ikon).
- **Catatan:** menambah halaman cukup menambah satu objek di sini; kedua navigasi ikut berubah.

### `isActive(pathname, href)`
- **Tujuan:** menentukan apakah menu aktif.
- **Aturan:** untuk `/` hanya cocok jika path tepat `/`; untuk menu lain cocok jika sama persis atau diawali `href + "/"`.
- **Contoh:** `/data?page=2` → pathname `/data` → aktif; `/datax` → tidak aktif karena tidak ada garis miring.

### `SidebarNav()`
- **Tujuan:** menu vertikal untuk desktop.
- **Tampilan aktif:** latar `bg-emerald-500/15`, teks terang, ring emerald, dan titik kecil di kanan.
- **Tampilan pasif:** teks slate, hover latar putih transparan.
- **Catatan:** lebar dan posisi sticky diatur oleh `layout.tsx`, bukan di sini.

### `MobileNav()`
- **Tujuan:** menu horizontal yang muncul di bawah header pada layar < `lg`.
- **Tampilan aktif:** latar `bg-emerald-600` dan teks putih.
- **Catatan:** memakai `table-scroll` dan `overflow-x-auto` agar bisa digeser jika menu tidak muat.

## 6. Penjelasan Kode Per Blok

**Deteksi menu aktif:**

```tsx
function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
```

Pengecualian `/` mencegah Dashboard selalu aktif ketika berada di halaman lain. `startsWith` dengan garis miring memastikan sub-route (jika ada) tetap menyorot menu induk.

**Render menu dari data:**

```tsx
{items.map(({ href, label, icon: Icon }) => {
  const active = isActive(pathname, href);
  return <Link key={href} href={href} className={...}>
    <Icon className="..." />
    <span className="font-medium">{label}</span>
  </Link>;
})}
```

Destructuring `icon: Icon` mengubah properti menjadi komponen yang bisa dirender dengan huruf kapital. Satu loop dipakai di kedua varian dengan class berbeda.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[usePathname] --> B[items.map]
  B --> C{isActive?}
  C -- ya --> D[class aktif]
  C -- tidak --> E[class pasif]
  D --> F[Link]
  E --> F
```

## 8. Hubungan dengan File Lain

`layout.tsx` merender kedua komponen. `icons.tsx` menyediakan ikon. Setiap `href` harus cocok dengan folder route di `app/`; jika route di-rename, ubah `items`.

## 9. Tips Modifikasi

- **Menambah menu:** tambah objek di `items` dan pastikan route-nya ada.
- **Mengubah urutan:** urutan array menentukan urutan tampilan di kedua navigasi.
- **Menu dengan badge angka:** tambahkan field `badge` dan render di samping label; perlu data dari server, sehingga bisa dikirim sebagai prop dari layout.
- **Jangan** memakai `usePathname` di server component; file ini sudah client.
