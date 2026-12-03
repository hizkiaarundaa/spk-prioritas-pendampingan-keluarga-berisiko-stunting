# app/klasifikasi/page.tsx

## 1. Ringkasan

Halaman **Klasifikasi C4.5** (`/klasifikasi`) yang menampilkan evaluasi model: kartu akurasi/presisi/recall/F1, perbandingan C4.5 vs Naive Bayes, confusion matrix, kontribusi fitur, pohon keputusan, aturan IF–THEN, form skrining keluarga baru, dan tabel 4 anomali label. Ini halaman akademik utama untuk mempertanggungjawabkan metode C4.5.

## 2. Jenis File

- **Server Component async** (membaca `searchParams` untuk `real`).
- `dynamic = "force-dynamic"`.

## 3. Dependensi

**Import dari dalam project:**
- [`lib/model.ts`](../../lib/model.md) — `getModelBundle`, `featureLabel`.
- [`lib/c45.ts`](../../lib/c45.md) — tipe `Metrics`.
- [`lib/format.ts`](../../lib/format.md) — `maskName`, `nf`.
- [`lib/rule.ts`](../../lib/rule.md) — `aturanBkkbn`.
- [`lib/types.ts`](../../lib/types.md) — `FAKTOR_PENAPISAN`, `FAKTOR_SASARAN`.
- [`components/ui.tsx`](../../components/ui.md) — `Badge`, `Bar`, `Card`, `PageHeader`, `SectionHeader`, `StatCard`.
- [`components/tree-view.tsx`](../../components/tree-view.md) — render pohon rekursif.
- [`components/screening-form.tsx`](../../components/screening-form.md) — form skrining.
- [`components/icons.tsx`](../../components/icons.md) — ikon.

**Import dari library luar:** `next/link`.

## 4. Dipakai Oleh

Route `/klasifikasi`; ditautkan dari sidebar, dashboard (“Evaluasi model”), dan halaman lain.

## 5. Penjelasan Komponen / Perhitungan

### `pct(n, digits = 2)`
- **Tujuan:** format rasio 0–1 menjadi persen dengan koma.
- **Contoh:** `0.9958` → `"99,58%"`.

### `ConfusionMatrix({ metrics, judul })`
- **Tujuan:** menampilkan tp/fp/fn/tn dalam tabel 2×2.
- **Warna:** sel diagonal (tp/tn) diberi latar rose/emerald.
- **Label:** “true positive”, “false negative”, dll.
- **Catatan:** `judul.includes("C4.5")` menentukan tone badge.

### `KlasifikasiPage({ searchParams })`
- **Parameter:** `real=1` untuk nama asli pada tabel anomali.
- **Data:** `getModelBundle()` → `metricsC45`, `metricsNB`, `tree`, `rules`, `importance`, `anomali`.
- **Metrik yang dibandingkan:** akurasi, presisi, recall, F1; selisih dalam “pp” (percentage point).
- **Aturan utama:** `model.rules.filter(label === "V")`, ditampilkan semua (bukan hanya 8).
- **Skrining:** `<ScreeningForm />` memanggil server action.
- **Anomali:** 4 baris; kolom label mitra vs aturan, dengan catatan “kemungkinan override manual”.

### Kartu metrik
- **C4.5:** akurasi 99,58%, presisi 100%, recall 98,77%, F1 99,38%, macro F1 99,53%.
- **NB:** akurasi 93,47%, presisi 100%, recall 80,98%, F1 89,49%.

### Kontribusi fitur
- **Sumber:** `model.importance` (n × gainRatio, dinormalisasi).
- **Tampilan:** bar dan persentase; fitur > 30% diberi warna emerald.

### Pohon keputusan
- **Sumber:** `model.tree`; `TreeView` merender node split dan leaf.
- **Catatan:** pohon bisa dalam; container tidak dibatasi tinggi, berbeda dengan aturan yang `max-h-[520px]`.

### Aturan IF–THEN
- **Format:** “JIKA fitur = Ya DAN … MAKA berisiko”, dengan `n` dan keyakinan.
- **Catatan:** semua kondisi ditampilkan; tidak ada ELSE.

## 6. Penjelasan Kode Per Blok

**Perbandingan metrik:**

```ts
const metrik = [
  { label: "Akurasi", a: c45.accuracy, b: nb.accuracy },
  { label: "Presisi", a: c45.precision, b: nb.precision },
  { label: "Recall", a: c45.recall, b: nb.recall },
  { label: "F1-score", a: c45.f1, b: nb.f1 },
];
```

Selisih dihitung `a - b` dan ditampilkan dengan tanda `+`/`-`; positif berarti C4.5 lebih baik.

**Filter aturan berisiko:**

```ts
const aturanUtama = model.rules.filter((r) => r.label === "V");
```

Hanya aturan yang berujung “berisiko” yang ditampilkan; aturan “tidak berisiko” tetap ada di `model.rules` tetapi tidak relevan untuk skrining.

**Mode nama:**

```ts
const real = (Array.isArray(realParam) ? realParam[0] : realParam) === "1";
...
{real ? k.kepala : maskName(k.kepala)}
```

Hanya tabel anomali yang menampilkan nama; bagian lain tidak memuat identitas.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[KlasifikasiPage] --> B[getModelBundle]
  B --> C[metricsC45 + metricsNB]
  B --> D[tree]
  B --> E[rules]
  B --> F[importance]
  B --> G[anomali]
  C --> H[ kartu + tabel + confusion ]
  D --> I[TreeView]
  E --> J[daftar aturan]
  F --> K[bar kontribusi]
  G --> L[tabel anomali]
  H --> M[render]
  I --> M
  J --> M
  K --> M
  L --> M
```

## 8. Hubungan dengan File Lain

Model bundle dibangun dari database dan algoritma di `lib`. `TreeView` merender pohon. `ScreeningForm` mengirim ke `actions.ts`. Tautan `?real=1` hanya memengaruhi tabel anomali.

## 9. Tips Modifikasi

- **Menampilkan lebih banyak aturan:** hapus `.slice(0, 8)` jika memakai `rulesUtama`; saat ini halaman memakai `aturanUtama` (semua aturan V).
- **Menambah metrik:** tambahkan ke array `metrik`; confusion matrix tidak otomatis.
- **Mengubah ambang warna kontribusi:** ubah `f.score > 0.3`.
- **Jangan** menampilkan nama asli secara default; ini data sensitif.
- **Catatan akademik:** akurasi tinggi karena label mitra diturunkan dari aturan yang sama; jelaskan sebagai validasi aturan, bukan prediksi masa depan.
