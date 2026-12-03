# 01 — Alur Sistem

Dokumen ini menelusuri perjalanan data dari file mentah sampai keputusan pendampingan, lalu menjelaskan bagaimana Next.js App Router menyusun semuanya.

## 1. Alur Besar

```mermaid
flowchart LR
  A[KRS mentah / CSV] --> B[data/seed.json<br/>949 baris]
  B --> C[(SQLite<br/>data/sipenting.db)]
  C --> D[lib/db.ts<br/>query]
  D --> E[lib/model.ts<br/>training + cache]
  E --> F[lib/c45.ts<br/>pohon, aturan, metrik]
  E --> G[lib/naivebayes.ts<br/>pembanding]
  D --> H[lib/saw.ts<br/>skor + peringkat]
  D --> I[lib/analytics.ts<br/>agregasi]
  F --> J[/klasifikasi]
  H --> K[/prioritas]
  I --> L[/laporan]
  J --> M[/pendampingan]
  K --> M
  M --> N[(tabel pendampingan)]
  N --> L
  N --> D
```

**Bacaan singkat:**

1. Data 949 keluarga disimpan di `seed.json`, lalu dimasukkan ke SQLite saat pertama kali dijalankan.
2. `lib/model.ts` melatih C4.5 dan Naive Bayes dari data tersebut, lalu meng-cache hasilnya.
3. `lib/saw.ts` merangking hanya keluarga berisiko (`kategori = "V"`).
4. Halaman menampilkan hasil; petugas mencatat pendampingan.
5. Catatan baru masuk ke tabel `pendampingan` dan memengaruhi dashboard/laporan setelah revalidasi.

## 2. Skenario C4.5 — Skrining Keluarga Baru

Misalkan petugas mencentang **jamban** dan **bukan KB modern**, tanpa faktor lain.

**Langkah 1 — Form mengirim checkbox.**
`ScreeningForm` mengirim `jamban=on` dan `bukanKb=on`; checkbox lain tidak dikirim.

**Langkah 2 — Server action menormalkan.**
`prediksiAction` mengubah setiap fitur: `"on"` → `"V"`, selain itu `"X"`.

```
{ air:"X", jamban:"V", muda:"X", tua:"X", dekat:"X",
  banyak:"X", bukanKb:"V", anak023:"X", anak2459:"X", pusHamil:"X" }
```

**Langkah 3 — Model memprediksi.**
`predictTree` menelusuri pohon dari akar. Pada data mitra, akar adalah **jamban** (gain ratio 0,699). Karena `jamban = "V"`, jalur langsung menuju daun **berisiko**.

**Langkah 4 — Hasil.**
`PrediksiState` berisi:

- `c45 = "V"`, `c45Confidence = 1`
- `nb = "V"`, `nbProbability` (pembanding)
- `path = [{ feature:"jamban", value:"V" }]`
- `faktorAktif = ["Jamban tidak layak"]`

**Langkah 5 — Tampilan.**
Panel kanan menampilkan badge “Berisiko”, keyakinan 100%, jalur keputusan, dan rekomendasi awal.

> Jika nilai fitur tidak pernah muncul saat training, `predictTree` memakai mayoritas node terakhir, bukan error. Ini penting untuk kombinasi baru.

## 3. Skenario SAW — Mengubah Bobot dan Merangking

Misalkan petugas ingin menaikkan bobot sanitasi (`w1`) dari 30 menjadi 50.

**Langkah 1 — Form bobot.**
`BobotForm` mengubah state lokal, lalu submit `GET /prioritas?w1=50&w2=20&w3=15&w4=10&w5=15&w6=10`.

**Langkah 2 — Server membaca query.**
`parseWeights` memvalidasi setiap nilai (0–100). Nilai tidak valid kembali ke default.

**Langkah 3 — Normalisasi bobot.**
Total = 125 → `w1 = 0,40`, `w2 = 0,16`, `w3 = 0,12`, `w4 = 0,08`, `w5 = 0,12`, `w6 = 0,08`.

**Langkah 4 — Hitung skor.**
Untuk setiap dari 326 keluarga berisiko:

```
r_benefit = x / max
r_cost    = min / x
skor      = Σ (w_j × r_j)
```

Contoh keluarga dengan 2 faktor, non-KB, peringkat 1, tanpa baduta/balita/hamil (max faktor = 4):

```
0,30×0,50 + 0,15×1 + 0,10×1 = 0,400
```

**Langkah 5 — Urutkan dan bagi kelas.**
Skor menurun; seri dipecah faktor terbanyak lalu `id`. Peringkat 1–326 dibagi persentil: 20% teratas Tinggi (65), 30% berikutnya Sedang (98), sisanya Rendah (163).

**Langkah 6 — Tampilkan/ekspor.**
Tabel menampilkan 30 per halaman; CSV memakai bobot yang sama lewat `weightsToQuery`.

## 4. Skenario Pendampingan — Menutup Siklus

1. Petugas membuka `/pendampingan?keluarga=42`.
2. Halaman memanggil `getKeluargaById(42)`, lalu merender `PendampinganForm`.
3. Form mengirim `keluargaId`, `tanggal`, `jenis`, `petugas`, `catatan`.
4. `simpanPendampingan` memvalidasi: keluarga ada, tanggal/jenis/petugas tidak kosong.
5. `addPendampingan` menulis satu baris ke SQLite.
6. `revalidatePath` menyegarkan `/pendampingan`, `/`, dan `/laporan`.
7. Status “belum” berubah karena `logSet` sekarang memuat id 42.

**Aturan status:** keluarga dianggap **sudah** jika kolom `pendampingan` dari data mitra terisi **atau** ada catatan baru di tabel `pendampingan`. Keluarga dianggap **belum** hanya jika keduanya kosong.

## 5. Sequence Diagram

### 5.1 Memuat dashboard

```mermaid
sequenceDiagram
  participant B as Browser
  participant N as Next.js Server
  participant DB as SQLite
  participant M as Model Cache
  B->>N: GET /
  N->>DB: getAllKeluarga()
  N->>DB: getPendampingan() + getKeluargaSudahDidampingi()
  N->>M: getModelBundle()
  alt cache kosong
    M->>DB: getAllKeluarga()
    M->>M: buildTree + CV + rules
  end
  N->>N: computeSaw(risiko) + agregasi
  N-->>B: HTML dashboard
```

### 5.2 Skrining keluarga baru

```mermaid
sequenceDiagram
  participant U as Petugas
  participant F as ScreeningForm (client)
  participant A as prediksiAction (server)
  participant M as getModelBundle
  participant C as predictTree
  U->>F: centang faktor + submit
  F->>A: FormData
  A->>A: on → V, lainnya → X
  A->>M: ambil pohon
  M-->>A: tree
  A->>C: predictTree(tree, row)
  C-->>A: label + confidence + path
  A-->>F: PrediksiState
  F-->>U: badge, %, jalur, rekomendasi
```

### 5.3 Mengubah bobot SAW

```mermaid
sequenceDiagram
  participant U as Petugas
  participant F as BobotForm (client)
  participant P as /prioritas (server)
  participant S as computeSaw
  U->>F: geser slider
  F->>P: GET /prioritas?w1=50...
  P->>P: parseWeights + validasi
  P->>S: computeSaw(risiko, criteria)
  S-->>P: items + tiers + min/max
  P-->>U: tabel + detail + statistik
```

### 5.4 Menyimpan pendampingan

```mermaid
sequenceDiagram
  participant U as Petugas
  participant F as PendampinganForm
  participant A as simpanPendampingan
  participant DB as SQLite
  U->>F: isi tanggal/jenis/petugas
  F->>A: FormData
  A->>DB: getKeluargaById(id)
  alt tidak ada / field kosong
    A-->>F: status error + pesan
  else valid
    A->>DB: addPendampingan(...)
    A->>A: revalidatePath 3 halaman
    A-->>F: status ok + pesan
  end
```

## 6. Bagaimana App Router Menyusun Ini

### File sebagai route

| File | URL | Peran |
|---|---|---|
| `app/layout.tsx` | semua | kerangka HTML + sidebar |
| `app/page.tsx` | `/` | dashboard |
| `app/data/page.tsx` | `/data` | tabel keluarga |
| `app/klasifikasi/page.tsx` | `/klasifikasi` | metrik + pohon + skrining |
| `app/prioritas/page.tsx` | `/prioritas` | SAW |
| `app/pendampingan/page.tsx` | `/pendampingan` | tindak lanjut |
| `app/laporan/page.tsx` | `/laporan` | rekap cetak |
| `app/api/export/data/route.ts` | `/api/export/data` | CSV semua data |
| `app/api/export/prioritas/route.ts` | `/api/export/prioritas` | CSV peringkat |

### Server vs client

- **Server component (default):** halaman dan `layout.tsx`. Boleh `async`, boleh menyentuh database, tidak boleh memakai hook/event.
- **Client component (`"use client"`):** `nav`, `bobot-form`, `screening-form`, `pendampingan-form`, `print-button`. Dipakai untuk state, event, dan `useActionState`.
- **Server action (`"use server"`):** `app/actions.ts`. Dipanggil dari form client, dieksekusi di server.
- **Route handler:** `GET` di folder `api/`. Mengembalikan `Response`, bukan HTML.

### `searchParams` adalah Promise

Di Next.js 16, `searchParams` harus di-`await`:

```tsx
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
}
```

Karena itu halaman data/prioritas/pendampingan/klasifikasi bertipe `async`.

### Selalu dinamis

Semua halaman memakai `export const dynamic = "force-dynamic"` agar data SQLite tidak di-cache saat build. Tanpa ini, halaman bisa menampilkan data lama atau gagal saat build karena database belum ada.

### Alur request

```mermaid
flowchart TD
  A[Request] --> B{Route}
  B -- halaman --> C[Server Component]
  C --> D[lib/db + lib/model]
  D --> E[HTML + client islands]
  E --> F[Hydration]
  B -- form action --> G[Server Action]
  G --> H[validasi + tulis DB]
  H --> I[revalidatePath]
  B -- api --> J[Route Handler]
  J --> K[CSV Response]
```

## 7. Format Data Antar Lapisan

### 7.1 Database → `Keluarga`

```ts
{
  id: 1, desa: "Bangunan Wuwuk", rt: "RT I", dusun: "DUSUN I",
  kki: "71100520020100 001007008", kepala: "DEDY REWUR",
  jamban: "X", bukanKb: "X", peringkat: "1", kategori: "X",
  pendampingan: "1", ...
}
```

Semua nilai faktor adalah string `"V"`/`"X"`.

### 7.2 `Keluarga` → `DataRow` (C4.5)

```ts
{
  kategori: "X",
  air: "X", jamban: "X", muda: "X", tua: "X", dekat: "X",
  banyak: "X", bukanKb: "X",
  anak023: "X", anak2459: "X", pusHamil: "X"
}
```

Hanya 10 fitur + target. `pus` dan identitas tidak dipakai model.

### 7.3 `TreeNode`

```ts
// split
{ kind:"split", feature:"jamban", gain:0.5903, gainRatio:0.6994,
  splitInfo:0.8441, n:949, counts:{V:326,X:623},
  branches:[{ value:"V", node:{...} }, { value:"X", node:{...} }] }

// leaf
{ kind:"leaf", label:"V", n:258, counts:{V:258} }
```

### 7.4 `SawResult` per item

```ts
{
  keluarga: {...},
  values:     { faktor:2, baduta:0, balita:0, hamil:0, nonKb:1, kesejahteraan:1 },
  normalized: { faktor:0.5, baduta:0, ..., kesejahteraan:1 },
  contributions: { faktor:0.15, ..., kesejahteraan:0.10 },
  score: 0.40,
  rank: 12,
  tier: "Tinggi"
}
```

### 7.5 Form → server action

`FormData` berisi string. Checkbox hanya ada jika dicentang; `keluargaId` dikirim lewat hidden input.

### 7.6 CSV

Array header + array baris string, di-escape `lib/csv.ts`, diberi BOM, lalu dikirim sebagai `text/csv` dengan `Content-Disposition: attachment`.

## 8. Titik Rawan dan Cara Menelusurinya

| Gejala | Kemungkinan penyebab | Mulai dari |
|---|---|---|
| Halaman kosong / error DB | `data/sipenting.db` korup atau Node < 22.5 | `lib/db.ts` |
| Angka dashboard tidak berubah | model di-cache, data berubah | restart server |
| Skrining selalu “Tidak berisiko” | checkbox `name` tidak cocok `FITUR_MODEL` | `screening-form.tsx` |
| CSV terbuka berantakan di Excel | delimiter/BOM | `lib/csv.ts` |
| Detail hilang saat ganti filter | detail dicari di `filtered` bukan `items` | `prioritas/page.tsx` |
| Nama asli tidak muncul | `?real=1` tidak diteruskan | `hrefWith` / route export |
| Build gagal tipe | `searchParams` tidak di-await | halaman async |

## 9. Ringkasan Satu Paragraf

Data 949 keluarga masuk ke SQLite, dilatih menjadi pohon C4.5 dan model Naive Bayes, lalu 326 keluarga berisiko dirangking dengan SAW. Petugas melihat hasil di dashboard/klasifikasi/prioritas, mencatat tindak lanjut di pendampingan, dan mencetak rekap di laporan. Setiap langkah adalah server component atau server action yang membaca/menulis SQLite; tidak ada API eksternal.
