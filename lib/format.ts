export const nf = new Intl.NumberFormat("id-ID");

export function persen(n: number, d: number, digits = 1): string {
  if (!d) return "0%";
  return `${((n / d) * 100).toFixed(digits).replace(".", ",")}%`;
}

export function desimal(n: number, digits = 3): string {
  return n.toFixed(digits).replace(".", ",");
}

export function tanggalIndo(iso: string): string {
  if (!iso) return "-";
  const date = new Date(iso + (iso.length === 10 ? "T00:00:00" : ""));
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function maskName(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => `${w[0]}***`)
    .join(" ");
}

export function maskKKI(kki: string): string {
  const clean = kki.replace(/\s+/g, "");
  if (clean.length <= 9) return "••••••";
  return `${clean.slice(0, 6)}••••••${clean.slice(-3)}`;
}

export function inisial(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}
