# components/bobot-form.tsx

## 1. Ringkasan

Form **pengaturan bobot SAW** di halaman prioritas. Setiap kriteria mendapat slider (0–50, langkah 5) dan input angka (0–100), dengan persentase bobot ternormalisasi yang dihitung langsung di browser. Submit mengirim `GET /prioritas?w1=...&w6=...`.

## 2. Jenis File

- **Client Component** (`"use client"`) karena memakai `useState` dan event `onChange`.
- Tidak memanggil server action; form memakai navigasi GET biasa.

## 3. Dependensi

**Import dari dalam project:**
- [`lib/saw.ts`](../lib/saw.md) — tipe `Kriteria`.
- [`components/icons.tsx`](icons.md) — `IconRank`.

**Import dari library luar:** `react` (`useState`).

## 4. Dipakai Oleh

[`app/prioritas/page.tsx`](../app/prioritas/page.md) — dirender dengan `initial={criteria}`.

## 5. Penjelasan Fungsi / Komponen

### `BobotForm({ initial })`
- **Props:** `initial: Kriteria[]` — enam kriteria aktif beserta bobotnya (bisa berasal dari query).
- **State:** `weights: number[]` diinisialisasi dari `initial.map(c => c.weight)`.
- **Total:** `weights.reduce((s, w) => s + w, 0)`.
- **Render per kriteria:**
  - Label kriteria.
  - Persentase `Math.round(weights[i] / total * 100)%`; jika total 0 → `0%`.
  - Slider `min=0 max=50 step=5`.
  - Input angka `name={w1..w6}` `min=0 max=100`.
  - Keterangan `Benefit`/`Cost` dan deskripsi kriteria.
- **Tombol:** “Hitung ulang prioritas” (submit), “Bobot default” (tautan `/prioritas`), dan teks total bobot.
- **Catatan:** slider dan input angka berbagi state yang sama; mengubah salah satu memperbarui yang lain.

## 6. Penjelasan Kode Per Blok

**State dan total:**

```tsx
const [weights, setWeights] = useState<number[]>(initial.map((c) => c.weight));
const total = weights.reduce((s, w) => s + w, 0);
```

Array angka dipilih agar indeks `i` langsung memetakan ke kriteria; `total` dihitung ulang setiap render untuk persentase.

**Slider yang memperbarui satu nilai:**

```tsx
onChange={(e) => {
  const next = [...weights];
  next[i] = Number(e.target.value);
  setWeights(next);
}}
```

Salinan array (`[...weights]`) wajib dibuat agar React mendeteksi perubahan referensi. Mutasi langsung `weights[i] = ...` tidak memicu render.

**Input angka dengan clamp:**

```tsx
next[i] = Math.max(0, Math.min(100, Number(e.target.value) || 0));
```

`Number("") || 0` menangani input kosong; clamp mencegah nilai negatif atau > 100 meskipun pengguna mengetik manual.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[initial weights] --> B[useState]
  B --> C[render slider + number]
  C --> D{onChange?}
  D -- slider --> E[set weights[i]]
  D -- angka --> F[clamp 0-100 lalu set]
  E --> G[total + persen dihitung ulang]
  F --> G
  G --> C
  C --> H[submit GET /prioritas?w1..w6]
```

## 8. Hubungan dengan File Lain

Halaman prioritas memanggil `parseWeights` atas query yang dihasilkan form ini. `computeSaw` menormalisasi ulang, sehingga total tidak harus 100. Tipe `Kriteria` berasal dari `lib/saw.ts`; menambah kriteria di sana otomatis menambah satu baris form.

## 9. Tips Modifikasi

- **Mengubah rentang slider:** ubah `max={50}`; validasi server tetap 0–100.
- **Menambah kriteria:** tidak perlu mengubah komponen; cukup tambah di `DEFAULT_KRITERIA` dan `nilaiKriteria`.
- **Preset bobot:** tambahkan tombol yang memanggil `setWeights([...])` sebelum submit.
- **Jangan** menghapus atribut `name` pada input angka; tanpa itu nilai tidak terkirim dan server memakai default.
