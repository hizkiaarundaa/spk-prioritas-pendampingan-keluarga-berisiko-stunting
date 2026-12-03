# lib/csv.ts

## 1. Ringkasan

Helper kecil untuk menghasilkan **CSV yang valid** dari array header dan baris. Menangani tanda kutip, koma, newline, serta menambahkan BOM UTF-8 agar Excel membaca huruf beraksen dan karakter Indonesia dengan benar.

## 2. Jenis File

- **Utility murni** TypeScript.
- Tidak memakai directive.

## 3. Dependensi

**Import dari dalam project:** tidak ada.
**Import dari library luar:** tidak ada.

## 4. Dipakai Oleh

- [`app/api/export/data/route.ts`](../app/api/export/data/route.md)
- [`app/api/export/prioritas/route.ts`](../app/api/export/prioritas/route.md)

## 5. Penjelasan Fungsi / Komponen

### `csvEscape(value): string`
- **Tujuan:** meng-escape satu nilai agar aman di dalam sel CSV.
- **Aturan:** jika mengandung `"`, `,`, `\n`, atau `\r`, bungkus dengan tanda kutip dan gandakan tanda kutip di dalamnya.
- **Contoh:** `Dedy, Rewur` → `"Dedy, Rewur"`; `A"B` → `"A""B"`.
- **Edge case:** `null`/`undefined` → string kosong.

### `toCsv(headers, rows): string`
- **Tujuan:** menyusun CSV lengkap.
- **Cara kerja:** escape header dan setiap sel, gabungkan dengan koma, gabungkan baris dengan `\r\n`, lalu tambahkan `\uFEFF` (BOM) di awal.
- **Return:** string siap dikirim sebagai response.
- **Catatan:** BOM membantu Excel; beberapa parser lain mungkin menampilkan karakter tak terlihat di awal kolom pertama.

## 6. Penjelasan Kode Per Blok

```ts
export function csvEscape(value: string | number): string {
  const s = String(value ?? "");
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}
```

Regex mendeteksi karakter yang memerlukan quoting. Penggandaan `"` adalah aturan resmi CSV (RFC 4180).

```ts
const lines = [headers.map(csvEscape).join(","), ...rows.map((row) => row.map(csvEscape).join(","))];
return "\uFEFF" + lines.join("\r\n");
```

Header dan baris diperlakukan sama; BOM ditambahkan paling depan.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[toCsv] --> B[escape header]
  B --> C[escape tiap sel]
  C --> D[gabung koma]
  D --> E[gabung CRLF]
  E --> F[tambah BOM]
```

## 8. Hubungan dengan File Lain

Kedua route ekspor membangun array header/rows, memanggil `toCsv`, lalu mengembalikan `Response` dengan `Content-Type: text/csv`. Tidak ada penyimpanan file di server.

## 9. Tips Modifikasi

- **Ingin delimiter titik koma:** ubah `join(",")` menjadi `join(";")` dan sesuaikan escape. Berguna untuk Excel locale Indonesia.
- **Tanpa BOM:** hapus `"\uFEFF"` jika CSV dipakai mesin, bukan Excel.
- **Jangan** memanggil `toCsv` dengan sel yang mengandung objek; ubah dulu ke string.
