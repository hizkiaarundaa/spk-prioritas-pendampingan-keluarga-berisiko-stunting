import type { ReactNode } from "react";
import type { Keluarga } from "@/lib/types";
import { faktorAktif } from "@/lib/rule";

export type Tone =
  | "emerald"
  | "rose"
  | "amber"
  | "sky"
  | "slate"
  | "violet";

const toneBadge: Record<Tone, string> = {
  emerald: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  rose: "bg-rose-50 text-rose-700 ring-rose-600/20",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/20",
  sky: "bg-sky-50 text-sky-700 ring-sky-600/20",
  slate: "bg-slate-100 text-slate-600 ring-slate-500/20",
  violet: "bg-violet-50 text-violet-700 ring-violet-600/20",
};

export function Badge({
  children,
  tone = "slate",
  className = "",
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${toneBadge[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}
    >
      {children}
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        {description && (
          <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

export function StatCard({
  label,
  value,
  unit,
  note,
  tone = "emerald",
  icon,
}: {
  label: string;
  value: string | number;
  unit?: string;
  note?: string;
  tone?: Tone;
  icon?: ReactNode;
}) {
  const bar: Record<Tone, string> = {
    emerald: "bg-emerald-500",
    rose: "bg-rose-500",
    amber: "bg-amber-500",
    sky: "bg-sky-500",
    slate: "bg-slate-400",
    violet: "bg-violet-500",
  };
  return (
    <Card className="relative overflow-hidden p-5">
      <div className={`absolute inset-y-0 left-0 w-1 ${bar[tone]}`} />
      <div className="flex items-start justify-between gap-2 pl-1">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            {label}
          </p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {value}
            {unit && (
              <span className="ml-1 text-sm font-medium text-slate-400">
                {unit}
              </span>
            )}
          </p>
          {note && <p className="mt-1 text-xs text-slate-500">{note}</p>}
        </div>
        {icon && (
          <div className="rounded-xl bg-slate-50 p-2 text-slate-400">
            {icon}
          </div>
        )}
      </div>
    </Card>
  );
}

export function Bar({
  value,
  max = 100,
  tone = "emerald",
  height = "h-2",
}: {
  value: number;
  max?: number;
  tone?: Tone;
  height?: string;
}) {
  const colors: Record<Tone, string> = {
    emerald: "bg-emerald-500",
    rose: "bg-rose-500",
    amber: "bg-amber-500",
    sky: "bg-sky-500",
    slate: "bg-slate-400",
    violet: "bg-violet-500",
  };
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className={`w-full overflow-hidden rounded-full bg-slate-100 ${height}`}>
      <div
        className={`h-full rounded-full ${colors[tone]}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-600">
          {eyebrow}
        </p>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
          {title}
        </h1>
        {description && (
          <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-500">
            {description}
          </p>
        )}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function FactorChips({
  keluarga,
  max = 3,
}: {
  keluarga: Keluarga;
  max?: number;
}) {
  const faktor = faktorAktif(keluarga);
  if (!faktor.length) {
    return <span className="text-xs text-slate-400">Tidak ada faktor</span>;
  }
  return (
    <span className="flex flex-wrap gap-1">
      {faktor.slice(0, max).map((f) => (
        <Badge key={f.key} tone="rose">
          {f.pendek}
        </Badge>
      ))}
      {faktor.length > max && (
        <Badge tone="slate">+{faktor.length - max}</Badge>
      )}
    </span>
  );
}

export function KategoriBadge({ kategori }: { kategori: string }) {
  return kategori === "V" ? (
    <Badge tone="rose">Berisiko</Badge>
  ) : (
    <Badge tone="emerald">Tidak berisiko</Badge>
  );
}

export function PrioritasBadge({ tier }: { tier: string }) {
  const tone = tier === "Tinggi" ? "rose" : tier === "Sedang" ? "amber" : "sky";
  return <Badge tone={tone}>{tier}</Badge>;
}

export function EmptyState({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          className="h-5 w-5"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
      </div>
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      {description && (
        <p className="mt-1 max-w-sm text-xs text-slate-500">{description}</p>
      )}
    </div>
  );
}
