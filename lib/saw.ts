/**
 * Simple Additive Weighting (SAW) untuk prioritas pendampingan.
 * Hanya keluarga berisiko yang dirangking.
 */

import type { Keluarga } from "./types";

export type Kriteria = {
  key: string;
  label: string;
  deskripsi: string;
  type: "benefit" | "cost";
  weight: number;
};

export const DEFAULT_KRITERIA: Kriteria[] = [
  {
    key: "faktor",
    label: "Jumlah faktor penapisan",
    deskripsi:
      "Banyaknya faktor risiko yang terpenuhi (0–7). Semakin banyak, semakin prioritas.",
    type: "benefit",
    weight: 30,
  },
  {
    key: "baduta",
    label: "Ada anak 0–23 bulan",
    deskripsi:
      "Keluarga dengan baduta berada pada 1.000 hari pertama kehidupan sehingga lebih diprioritaskan.",
    type: "benefit",
    weight: 20,
  },
  {
    key: "balita",
    label: "Ada anak 24–59 bulan",
    deskripsi:
      "Keluarga dengan balita perlu pemantauan pertumbuhan dan deteksi dini stunting.",
    type: "benefit",
    weight: 15,
  },
  {
    key: "hamil",
    label: "PUS sedang hamil",
    deskripsi:
      "Kehamilan membutuhkan pendampingan gizi dan pemeriksaan kehamilan.",
    type: "benefit",
    weight: 10,
  },
  {
    key: "nonKb",
    label: "Bukan peserta KB modern",
    deskripsi:
      "Keluarga belum memakai kontrasepsi modern; relevan untuk intervensi KB.",
    type: "benefit",
    weight: 15,
  },
  {
    key: "kesejahteraan",
    label: "Peringkat kesejahteraan",
    deskripsi:
      "Peringkat 1 = paling sejahtera, 4 = paling rentan. Semakin rendah peringkat, semakin prioritas (cost).",
    type: "cost",
    weight: 10,
  },
];

export function nilaiKriteria(keluarga: Keluarga): Record<string, number> {
  const faktor = (
    [
      "air",
      "jamban",
      "muda",
      "tua",
      "dekat",
      "banyak",
      "bukanKb",
    ] as const
  ).filter((key) => keluarga[key] === "V").length;

  const peringkat = Number(keluarga.peringkat);
  const kesejahteraan =
    Number.isFinite(peringkat) && peringkat >= 1 && peringkat <= 4
      ? peringkat
      : 1; // belum teridentifikasi dianggap paling rentan

  return {
    faktor,
    baduta: keluarga.anak023 === "V" ? 1 : 0,
    balita: keluarga.anak2459 === "V" ? 1 : 0,
    hamil: keluarga.pusHamil === "V" ? 1 : 0,
    nonKb: keluarga.bukanKb === "V" ? 1 : 0,
    kesejahteraan,
  };
}

export type SawTier = "Tinggi" | "Sedang" | "Rendah";

export type SawItem = {
  keluarga: Keluarga;
  values: Record<string, number>;
  normalized: Record<string, number>;
  contributions: Record<string, number>;
  score: number;
  rank: number;
  tier: SawTier;
};

export type SawResult = {
  items: SawItem[];
  criteria: Kriteria[];
  totalWeight: number;
  tiers: Record<SawTier, number>;
  minScore: number;
  maxScore: number;
};

export function computeSaw(
  keluarga: Keluarga[],
  criteria: Kriteria[] = DEFAULT_KRITERIA
): SawResult {
  const totalWeight = criteria.reduce((sum, c) => sum + c.weight, 0);
  const weights = criteria.map((c) =>
    totalWeight > 0 ? c.weight / totalWeight : 1 / criteria.length
  );

  const valueMatrix = keluarga.map((k) => nilaiKriteria(k));

  const maxByKey: Record<string, number> = {};
  const minByKey: Record<string, number> = {};
  for (const c of criteria) {
    const values = valueMatrix.map((v) => v[c.key] ?? 0);
    maxByKey[c.key] = Math.max(...values, 1);
    minByKey[c.key] = Math.min(...values);
  }

  const items: SawItem[] = keluarga.map((k, i) => {
    const values = valueMatrix[i];
    const normalized: Record<string, number> = {};
    const contributions: Record<string, number> = {};
    let score = 0;

    criteria.forEach((c, j) => {
      const raw = values[c.key] ?? 0;
      let r: number;
      if (c.type === "benefit") {
        r = maxByKey[c.key] > 0 ? raw / maxByKey[c.key] : 0;
      } else {
        r = raw > 0 ? minByKey[c.key] / raw : 0;
      }
      normalized[c.key] = r;
      contributions[c.key] = r * weights[j];
      score += r * weights[j];
    });

    return {
      keluarga: k,
      values,
      normalized,
      contributions,
      score,
      rank: 0,
      tier: "Rendah" as SawTier,
    };
  });

  items.sort((a, b) => {
    if (Math.abs(b.score - a.score) > 1e-12) return b.score - a.score;
    if (b.values.faktor !== a.values.faktor)
      return b.values.faktor - a.values.faktor;
    return a.keluarga.id - b.keluarga.id;
  });

  const total = items.length;
  items.forEach((item, index) => {
    item.rank = index + 1;
    const percentile = (index + 1) / Math.max(total, 1);
    item.tier =
      percentile <= 0.2 ? "Tinggi" : percentile <= 0.5 ? "Sedang" : "Rendah";
  });

  const tiers: Record<SawTier, number> = { Tinggi: 0, Sedang: 0, Rendah: 0 };
  for (const item of items) tiers[item.tier]++;

  return {
    items,
    criteria,
    totalWeight,
    tiers,
    minScore: items.length ? items[items.length - 1].score : 0,
    maxScore: items.length ? items[0].score : 0,
  };
}

export function parseWeights(
  params: Record<string, string | string[] | undefined>
): Kriteria[] {
  return DEFAULT_KRITERIA.map((c, i) => {
    const raw = params[`w${i + 1}`];
    const value = Array.isArray(raw) ? raw[0] : raw;
    const parsed = Number(value);
    return {
      ...c,
      weight:
        Number.isFinite(parsed) && parsed >= 0 && parsed <= 100
          ? parsed
          : c.weight,
    };
  });
}

export function weightsToQuery(criteria: Kriteria[]): string {
  const q = new URLSearchParams();
  criteria.forEach((c, i) => q.set(`w${i + 1}`, String(c.weight)));
  return q.toString();
}
