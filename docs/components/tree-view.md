# components/tree-view.tsx

## 1. Ringkasan

Komponen **rekursif** untuk merender pohon keputusan C4.5 sebagai daftar bertingkat. Node split menampilkan nama fitur, gain ratio, jumlah sampel, dan cabang “Ya/Tidak”; node daun menampilkan label risiko dan `n`.

## 2. Jenis File

- **React Server Component** murni; tidak ada state atau hook.
- Rekursif: komponen memanggil dirinya sendiri untuk setiap cabang.

## 3. Dependensi

**Import dari dalam project:**
- [`lib/model.ts`](../lib/model.md) — `featureLabel`.
- [`lib/c45.ts`](../lib/c45.md) — tipe `TreeNode`.

**Import dari library luar:** tidak ada.

## 4. Dipakai Oleh

[`app/klasifikasi/page.tsx`](../app/klasifikasi/page.md) — `<TreeView node={model.tree} />`.

## 5. Penjelasan Fungsi / Komponen

### `TreeView({ node })`
- **Props:** `node: TreeNode` — union `leaf` atau `split`.
- **Jika `leaf`:**
  - Badge sebaris dengan warna rose untuk `label === "V"` (Berisiko) dan emerald untuk lainnya.
  - Teks `→ Berisiko` / `→ Tidak berisiko` dan `n=...`.
- **Jika `split`:**
  - Baris judul: `featureLabel(node.feature)`, `gain ratio` 3 desimal, dan `n`.
  - Daftar cabang dengan garis kiri (`border-l`).
  - Setiap cabang: label nilai (`V` → “Ya”, `X` → “Tidak”, nilai lain apa adanya), lalu `<TreeView node={branch.node} />`.
- **Catatan:** tidak ada pembatasan kedalaman; pohon dalam akan memanjang ke bawah.

## 6. Penjelasan Kode Per Blok

**Kasus daun:**

```tsx
if (node.kind === "leaf") {
  return (
    <div className={`... ${node.label === "V" ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}>
      → {node.label === "V" ? "Berisiko" : "Tidak berisiko"}
      <span className="font-normal text-slate-400">n={node.n}</span>
    </div>
  );
}
```

Pemeriksaan `kind` mempersempit tipe union, sehingga `node.label` dan `node.n` aman diakses.

**Rekursi cabang:**

```tsx
{node.branches.map((branch) => (
  <div key={branch.value}>
    <span>{branch.value === "V" ? "Ya" : branch.value === "X" ? "Tidak" : branch.value}</span>
    <div className="min-w-0 flex-1">
      <TreeView node={branch.node} />
    </div>
  </div>
))}
```

`key={branch.value}` unik karena setiap fitur hanya punya satu cabang per nilai. `min-w-0` mencegah teks panjang meluap.

## 7. Alur Eksekusi dalam File

```mermaid
flowchart TD
  A[TreeView node] --> B{kind = leaf?}
  B -- ya --> C[badge label + n]
  B -- tidak --> D[fitur + gain ratio + n]
  D --> E[map cabang]
  E --> F[TreeView anak]
  F --> B
```

## 8. Hubungan dengan File Lain

Pohon berasal dari `buildTree` di `lib/c45.ts` lewat `getModelBundle`. `featureLabel` menerjemahkan key menjadi label panjang. Komponen ini hanya membaca; tidak mengubah model.

## 9. Tips Modifikasi

- **Merapikan pohon besar:** tambahkan `max-h` + `overflow-auto` di container halaman, atau buat cabang bisa dilipat (perlu client component).
- **Menampilkan confidence daun:** tambahkan `(node.counts.V / node.n)` sebagai persentase.
- **Mengubah warna:** warna label sebaiknya konsisten dengan `KategoriBadge` di `ui.tsx`.
- **Jangan** mengubah bentuk `TreeNode` di `lib/c45.ts` tanpa menyesuaikan komponen ini.
