import { belumDidampingi, pendampinganLabel, type Keluarga } from "./types";
import { programUntukFaktor } from "./rule";

export function sudahDidampingi(
  k: Keluarga,
  logSet: Set<number>
): boolean {
  return !belumDidampingi(k.pendampingan) || logSet.has(k.id);
}

export type RekapDesa = {
  desa: string;
  total: number;
  berisiko: number;
  belum: number;
  rt: number;
  persenRisiko: number;
  persenBelum: number;
};

export function rekapPerDesa(
  rows: Keluarga[],
  logSet: Set<number>
): RekapDesa[] {
  const map = new Map<string, Keluarga[]>();
  for (const row of rows) {
    const arr = map.get(row.desa);
    if (arr) arr.push(row);
    else map.set(row.desa, [row]);
  }

  return [...map.entries()]
    .map(([desa, list]) => {
      const berisiko = list.filter((r) => r.kategori === "V");
      const belum = berisiko.filter((r) => !sudahDidampingi(r, logSet));
      const rt = new Set(list.map((r) => `${r.rt}|${r.dusun}`)).size;
      return {
        desa,
        total: list.length,
        berisiko: berisiko.length,
        belum: belum.length,
        rt,
        persenRisiko: list.length ? (berisiko.length / list.length) * 100 : 0,
        persenBelum: berisiko.length
          ? (belum.length / berisiko.length) * 100
          : 0,
      };
    })
    .sort((a, b) => b.berisiko - a.berisiko);
}

export const FAKTOR_LIST = [
  { key: "jamban", label: "Jamban tidak layak" },
  { key: "bukanKb", label: "Bukan peserta KB modern" },
  { key: "tua", label: "PUS terlalu tua (35–40 th)" },
  { key: "banyak", label: "Anak terlalu banyak (≥3)" },
  { key: "air", label: "Air minum tidak layak" },
  { key: "muda", label: "PUS terlalu muda (<20 th)" },
  { key: "dekat", label: "Kehamilan terlalu dekat (<2 th)" },
] as const;

export function prevalensiFaktor(rows: Keluarga[]) {
  return FAKTOR_LIST.map((f) => {
    const count = rows.filter(
      (r) => r[f.key as keyof Keluarga] === "V"
    ).length;
    return {
      ...f,
      count,
      persen: rows.length ? (count / rows.length) * 100 : 0,
    };
  }).sort((a, b) => b.count - a.count);
}

export function distribusiPendampingan(rows: Keluarga[]) {
  const map = new Map<string, number>();
  for (const row of rows) {
    const label = pendampinganLabel(row.pendampingan);
    map.set(label, (map.get(label) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count);
}

export function programPerDesa(rows: Keluarga[]) {
  const hasil: {
    desa: string;
    faktor: string;
    jumlah: number;
    program: string;
  }[] = [];

  for (const desa of [...new Set(rows.map((r) => r.desa))]) {
    const list = rows.filter((r) => r.desa === desa && r.kategori === "V");
    if (!list.length) continue;
    let topKey = "jamban";
    let topCount = -1;
    for (const f of FAKTOR_LIST) {
      const c = list.filter(
        (r) => r[f.key as keyof Keluarga] === "V"
      ).length;
      if (c > topCount) {
        topCount = c;
        topKey = f.key;
      }
    }
    hasil.push({
      desa,
      faktor: FAKTOR_LIST.find((f) => f.key === topKey)?.label ?? topKey,
      jumlah: topCount,
      program: programUntukFaktor(topKey),
    });
  }

  return hasil.sort((a, b) => b.jumlah - a.jumlah);
}

export function rekapPerRt(rows: Keluarga[]) {
  const map = new Map<string, { desa: string; rt: string; dusun: string; total: number; berisiko: number }>();
  for (const row of rows) {
    const key = `${row.desa}|${row.rt}|${row.dusun}`;
    const item = map.get(key) ?? {
      desa: row.desa,
      rt: row.rt,
      dusun: row.dusun,
      total: 0,
      berisiko: 0,
    };
    item.total++;
    if (row.kategori === "V") item.berisiko++;
    map.set(key, item);
  }
  return [...map.values()].sort(
    (a, b) => b.berisiko - a.berisiko || b.total - a.total
  );
}
