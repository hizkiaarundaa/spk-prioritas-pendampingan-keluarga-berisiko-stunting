export type YaTidak = "V" | "X" | "-";

export type Keluarga = {
  id: number;
  desa: string;
  rt: string;
  dusun: string;
  no: number;
  kki: string;
  kepala: string;
  istri: string;
  anak023: string;
  anak2459: string;
  pus: string;
  pusHamil: string;
  air: string;
  jamban: string;
  muda: string;
  tua: string;
  dekat: string;
  banyak: string;
  bukanKb: string;
  kategori: string;
  peringkat: string;
  pendampingan: string;
};

export type Pendampingan = {
  id: number;
  keluargaId: number;
  tanggal: string;
  jenis: string;
  petugas: string;
  catatan: string;
  createdAt: string;
  kepala?: string;
  desa?: string;
  rt?: string;
};

export type DataRow = Record<string, string>;

export const FAKTOR_PENAPISAN = [
  { key: "air", label: "Air minum tidak layak", pendek: "Air" },
  { key: "jamban", label: "Jamban tidak layak", pendek: "Jamban" },
  { key: "muda", label: "PUS terlalu muda (<20 th)", pendek: "Muda" },
  { key: "tua", label: "PUS terlalu tua (35–40 th)", pendek: "Tua" },
  { key: "dekat", label: "Kehamilan terlalu dekat (<2 th)", pendek: "Dekat" },
  { key: "banyak", label: "Anak terlalu banyak (≥3)", pendek: "Banyak" },
  { key: "bukanKb", label: "Bukan peserta KB modern", pendek: "Non-KB" },
] as const;

export const FAKTOR_SASARAN = [
  { key: "anak023", label: "Punya anak 0–23 bulan (baduta)", pendek: "Baduta" },
  { key: "anak2459", label: "Punya anak 24–59 bulan (balita)", pendek: "Balita" },
  { key: "pusHamil", label: "PUS sedang hamil", pendek: "Hamil" },
] as const;

export const FITUR_MODEL = [
  ...FAKTOR_PENAPISAN,
  ...FAKTOR_SASARAN,
] as const;

export const PENDAMPINGAN_LABEL: Record<string, string> = {
  "1": "Fasilitasi rujukan",
  "2": "Fasilitasi bansos",
  "3": "Fasilitasi KIE",
  "4": "Surveilans Elsimil",
  "5": "Surveilans EPPGBM",
  "6": "Bapak Asuh Anak Stunting (BAAS)",
  "7": "Pemberian Makanan Tambahan (PMT)",
  "8": "Tidak ada",
};

export function pendampinganLabel(kode: string): string {
  if (!kode) return "Tidak ada";
  return kode
    .split(",")
    .map((k) => PENDAMPINGAN_LABEL[k.trim()] ?? k)
    .join(", ");
}

export function belumDidampingi(kode: string): boolean {
  return !kode || kode.split(",").every((k) => k.trim() === "8" || k.trim() === "");
}

export function peringkatLabel(kode: string): string {
  const n = Number(kode);
  if (!n) return "Belum teridentifikasi";
  if (n >= 10) return "> 4";
  return String(n);
}
