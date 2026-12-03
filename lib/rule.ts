import type { Keluarga } from "./types";

/**
 * Aturan penapisan BKKBN yang ditemukan kembali oleh C4.5 pada data mitra:
 * berisiko jika jamban tidak layak, ATAU air minum tidak layak,
 * ATAU bukan peserta KB modern DAN (terlalu tua ATAU terlalu banyak anak).
 */
export function aturanBkkbn(k: Keluarga): boolean {
  return (
    k.jamban === "V" ||
    k.air === "V" ||
    (k.bukanKb === "V" && (k.tua === "V" || k.banyak === "V"))
  );
}

export function jumlahFaktor(k: Keluarga): number {
  return (
    [
      "air",
      "jamban",
      "muda",
      "tua",
      "dekat",
      "banyak",
      "bukanKb",
    ] as const
  ).filter((key) => k[key] === "V").length;
}

export function faktorAktif(
  k: Keluarga
): { key: string; label: string; pendek: string }[] {
  const faktor = [
    { key: "air", label: "Air minum tidak layak", pendek: "Air" },
    { key: "jamban", label: "Jamban tidak layak", pendek: "Jamban" },
    { key: "muda", label: "PUS terlalu muda (<20 th)", pendek: "Muda" },
    { key: "tua", label: "PUS terlalu tua (35–40 th)", pendek: "Tua" },
    { key: "dekat", label: "Kehamilan terlalu dekat (<2 th)", pendek: "Dekat" },
    { key: "banyak", label: "Anak terlalu banyak (≥3)", pendek: "Banyak" },
    { key: "bukanKb", label: "Bukan peserta KB modern", pendek: "Non-KB" },
  ] as const;

  return faktor
    .filter((f) => k[f.key as keyof Keluarga] === "V")
    .map((f) => ({ ...f }));
}

export function programUntukFaktor(key: string): string {
  switch (key) {
    case "jamban":
      return "Pemicuan STBM dan bantuan jamban layak";
    case "air":
      return "Penyediaan akses air minum layak";
    case "bukanKb":
      return "KIE KB dan layanan kontrasepsi modern";
    case "tua":
    case "muda":
    case "dekat":
    case "banyak":
      return "Konseling 4 Terlalu dan kesehatan reproduksi";
    default:
      return "KIE gizi dan pemantauan pertumbuhan";
  }
}
