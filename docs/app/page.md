# app/page.tsx

## 1. Ringkasan

Halaman **Dashboard** (`/`) yang merangkum kondisi 949 keluarga: empat kartu KPI, alur kerja 4 langkah, sebaran risiko per desa, faktor dominan, top 10 prioritas SAW, kesiapan model, dan catatan pendampingan terbaru. Semua angka dihitung ulang dari database pada setiap request.

## 2. Jenis File

- **Server Component** (async tidak diperlukan karena tidak memakai `searchParams`).
- `export const dynamic = "force-dynamic"` agar data selalu segar.

## 3. Dependensi

**Import dari dalam project:**
- [`lib/db.ts`](../lib/db.md) — `getAllKeluarga`, `getPendampingan`, `getKeluargaSudahDidampingi`.
- [`lib/saw.ts`](../lib/saw.md) — `computeSaw`.
- [`lib/analytics.ts`](../lib/analytics.md) — `rekapPerDesa`, `prevalensiFaktor`.
- [`lib/format.ts`](../lib/format.md) — `maskName`, `nf`, `persen`, `tanggalIndo`.
- [`lib/types.ts`](../lib/types.md) — `belumDidampingi`, `pendampinganLabel`.
- [`lib/rule.ts`](../lib/rule.md) — `aturanBkkbn`.
- [`lib/model.ts`](../lib/model.md) — `getModelBundle`.
- [`components/ui.tsx`](../components/ui.md) — `Badge`, `Bar`, `Card`, `FactorChips`, `PageHeader`, `PrioritasBadge`, `SectionHeader`, `StatCard`.
- [`components/icons.tsx`](../components/icons.md) — ikon.

**Import dari library luar:** `next/link`.

## 4. Dipakai Oleh

Next.js sebagai route `/`. Ditautkan dari sidebar dan beberapa tombol.

## 5. Penjelasan Komponen / Perhitungan

### `DashboardPage()`
- **Tujuan:** merender ringkasan.
- **Data yang diambil:**
  - `rows` — 949 keluarga.
  - `logs` — catatan pendampingan baru.
  - `logSet` — id yang punya catatan.
  - `model` — metrik C4.5/NB.
- **Perhitungan:**
  - `risiko = rows.filter(kategori === "V")` → 326.
  - `belum = risiko` yang belum didampingi dan tidak ada di `logSet` → 279.
  - `rekap = rekapPerDesa(rows, logSet)`.
  - `faktor = prevalensiFaktor(rows)`.
  - `saw = computeSaw(risiko)`; `top = saw.items.slice(0, 10)`.
  - `anomali = rows` yang labelnya berbeda dari `aturanBkkbn` → 4.
- **KPI:** total 949; berisiko 326 (34,4%); belum 279; prioritas tinggi 65.

### `langkah`
- **Tujuan:** ilustrasi alur Data KRS → C4.5 → SAW → Tindak lanjut.
- **Catatan:** angka “949 keluarga · 4 desa” statis di deskripsi.

### Tabel “Sebaran risiko per desa”
- **Kolom:** desa + jumlah RT, keluarga, berisiko, belum, bar proporsi.
- **Sumber:** `rekap` (diurutkan berisiko terbanyak).
- **Contoh:** Tutuyan 440/185, Kotabunan 265/85, Motongkad 130/44, Bangunan Wuwuk 114/12.

### Panel “Faktor risiko dominan”
- **Sumber:** `prevalensiFaktor(rows)`.
- **Menampilkan:** label, count, persen, bar.
- **Catatan:** dihitung dari 949 keluarga, bukan hanya 326.

### Tabel “10 prioritas teratas”
- **Sumber:** `saw.items.slice(0,10)`.
- **Kolom:** rank, nama disamarkan, wilayah, chip faktor, skor 3 desimal, badge kelas.
- **Catatan:** nama selalu disamarkan; dashboard tidak mendukung `?real=1`.

### Panel “Kesiapan data & model”
- **Isi:** akurasi C4.5 (99,58%), NB (93,47%), peringatan 4 anomali, tautan ke `/data`.

### Panel “Pendampingan terbaru”
- **Isi:** 4 catatan terbaru; jika kosong, ajakan ke `/pendampingan`.
- **Catatan:** nama memakai `maskName`.

## 6. Penjelasan Kode Per Blok

**Filter belum didampingi:**

```ts
const belum = risiko.filter((r) => belumDidampingi(r.pendampingan) && !logSet.has(r.id));
```

Dua sumber status: kolom `pendampingan` dari data mitra dan catatan baru di tabel `pendampingan`. Keluarga dianggap belum hanya jika **keduanya** kosong.

**Top 10 SAW:**

```ts
const saw = computeSaw(risiko);
const top = saw.items.slice(0, 10);
```

`computeSaw` sudah mengurutkan; slice mengambil 10 teratas. Bobot default dipakai karena dashboard tidak menerima query bobot.

**Anomali:**

```ts
const anomali = rows.filter((k) => (k.kategori === "V") !== aturanBkkbn(k));
```

Perbandingan boolean; jika label mitra `V` tetapi aturan `false` (atau sebaliknya), baris dihitung anomali.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[DashboardPage] --> B[getAllKeluarga]
  A --> C[getPendampingan + logSet]
  A --> D[getModelBundle]
  B --> E[filter risiko]
  E --> F[computeSaw]
  E --> G[rekapPerDesa]
  B --> H[prevalensiFaktor]
  F --> I[top 10]
  D --> J[akurasi + anomali]
  C --> K[4 catatan terbaru]
  I --> L[render]
  G --> L
  H --> L
  J --> L
  K --> L
```

## 8. Hubungan dengan File Lain

Halaman ini adalah konsumen terbesar `lib`: database, SAW, analitik, model, format, rule, dan UI. Tautan mengarah ke `/prioritas`, `/klasifikasi`, `/laporan`, `/data`, dan `/pendampingan`.

## 9. Tips Modifikasi

- **Menambah KPI:** tambahkan `StatCard` dan hitung dari `rows`/`saw`.
- **Mengubah top N:** ubah `slice(0, 10)`; tabel akan memanjang.
- **Mode nama asli:** dashboard belum mendukung `?real=1`; tambahkan `searchParams` jika diperlukan, tetapi pertimbangkan privasi.
- **Angka statis:** “949 keluarga · 4 desa” di `langkah` perlu diperbarui manual jika data berubah.
- **Performa:** halaman memanggil `getAllKeluarga` beberapa kali lewat fungsi berbeda; untuk dataset besar, pertimbangkan agregasi SQL.
