# components/screening-form.tsx

## 1. Ringkasan

Form **skrining keluarga baru** di halaman klasifikasi. Pengguna mencentang variabel yang terpenuhi, lalu server action `prediksiAction` mengembalikan status risiko C4.5, keyakinan, jalur keputusan, hasil pembanding Naive Bayes, dan rekomendasi awal. Ini satu-satunya form yang memakai model untuk data di luar database.

## 2. Jenis File

- **Client Component** (`"use client"`) karena memakai `useActionState`.
- Mengimpor server action dari `app/actions.ts`; Next.js membuat jembatan RPC otomatis.

## 3. Dependensi

**Import dari dalam project:**
- [`app/actions.ts`](../app/actions.md) — `prediksiAction`, tipe `PrediksiState`.
- [`lib/types.ts`](../lib/types.md) — `FAKTOR_PENAPISAN`, `FAKTOR_SASARAN`, `FITUR_MODEL`.
- [`components/ui.tsx`](ui.md) — `Badge`.
- [`components/icons.tsx`](icons.md) — `IconCheck`.

**Import dari library luar:** `react` (`useActionState`).

## 4. Dipakai Oleh

[`app/klasifikasi/page.tsx`](../app/klasifikasi/page.md).

## 5. Penjelasan Fungsi / Komponen

### `initial`
- **Tujuan:** state awal `{ status: "idle" }` sebelum prediksi pertama.

### `CheckGroup({ title, items, prefix })`
- **Tujuan:** merender satu kelompok checkbox.
- **Props:** `title`, `items` (array `{key,label}`), `prefix` (teks sebelum label; saat ini string kosong).
- **Perilaku:** setiap checkbox memakai `name={item.key}`, sehingga nilainya terbaca oleh `formData.get(key)` di server action.
- **Catatan:** `prefix` tidak dipakai secara visual karena pemanggil mengirim `""`, tetapi tersedia untuk kebutuhan label tambahan.

### `ScreeningForm()`
- **State:** `const [state, action, pending] = useActionState(prediksiAction, initial)`.
- **Layout:** dua kolom (`lg:grid-cols-5`): form 3 kolom, hasil 2 kolom.
- **Form:** dua `CheckGroup` — “Faktor penapisan” (7 item) dan “Sasaran keluarga” (3 item). Tombol submit dan tombol reset.
- **Tombol submit:** teks berubah menjadi “Menghitung…” dan `disabled` saat `pending`.
- **Panel hasil (jika `state.status === "ok"`):**
  - **C4.5:** badge Berisiko/Tidak berisiko, persentase keyakinan, bar warna (rose jika berisiko, emerald jika tidak).
  - **Naive Bayes:** label dan probabilitas sebagai pembanding.
  - **Jalur keputusan:** daftar langkah `fitur = Ya/Tidak`, dengan label dari `FITUR_MODEL`.
  - **Rekomendasi awal:** daftar faktor aktif.
- **Panel kosong:** ajakan mengisi form dan pengingat bahwa hasil adalah alat bantu, bukan pengganti verifikasi lapangan.

## 6. Penjelasan Kode Per Blok

**Checkbox yang menjadi fitur:**

```tsx
<input
  type="checkbox"
  name={item.key}
  className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
/>
```

`name` adalah kunci fitur (`jamban`, `bukanKb`, dst.). Checkbox yang tidak dicentang tidak dikirim; `prediksiAction` mengisi sisanya dengan `"X"`.

**Menampilkan keyakinan:**

```tsx
<p className="mt-1 text-2xl font-bold text-slate-900">
  {Math.round((state.c45Confidence ?? 0) * 100)}%
  <span className="ml-1 text-xs font-medium text-slate-400">keyakinan</span>
</p>
```

`?? 0` mencegah `NaN` jika confidence tidak ada. Bar memakai persentase yang sama agar visual dan angka konsisten.

**Jalur keputusan:**

```tsx
{state.path?.map((step, i) => (
  <li key={`${step.feature}-${i}`}>
    {FITUR_MODEL.find((f) => f.key === step.feature)?.label ?? step.feature}
    <span>{step.value === "V" ? "= Ya" : "= Tidak"}</span>
  </li>
))}
```

`FITUR_MODEL.find` menerjemahkan key menjadi label panjang; fallback ke key menjaga tampilan tetap masuk akal jika fitur tidak dikenal.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[Centang variabel] --> B[submit form]
  B --> C[prediksiAction di server]
  C --> D[state ok/error]
  D -- ok --> E[panel C4.5 + NB]
  E --> F[jalur keputusan]
  F --> G[rekomendasi faktor]
  D -- error --> H[pesan error]
```

## 8. Hubungan dengan File Lain

`prediksiAction` memakai `getModelBundle`, `predictTree`, dan `predictNaiveBayes`. Konstanta fitur berasal dari `lib/types.ts`; menambah fitur di sana otomatis menambah checkbox. `Badge` dan `IconCheck` menyediakan tampilan.

## 9. Tips Modifikasi

- **Menambah field non-biner:** form saat ini hanya checkbox; untuk fitur numerik perlu input baru dan penyesuaian `prediksiAction`.
- **Reset:** tombol `type="reset"` hanya membersihkan input, tidak mengosongkan panel hasil; tambahkan tombol yang memanggil ulang state awal jika perlu.
- **Pesan error:** panel hanya menangani `ok`; jika `status === "error"`, tambahkan blok pesan agar pengguna tahu penyebabnya.
- **Jangan** mengubah `name` checkbox tanpa menyesuaikan `FITUR_MODEL`; server action akan membaca `undefined`.
