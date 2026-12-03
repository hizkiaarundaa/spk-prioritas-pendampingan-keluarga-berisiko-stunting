"use client";

import { useState } from "react";
import type { Kriteria } from "@/lib/saw";
import { IconRank } from "./icons";

export function BobotForm({ initial }: { initial: Kriteria[] }) {
  const [weights, setWeights] = useState<number[]>(
    initial.map((c) => c.weight)
  );
  const total = weights.reduce((s, w) => s + w, 0);

  return (
    <form method="get" action="/prioritas">
      <div className="grid gap-4 md:grid-cols-2">
        {initial.map((c, i) => (
          <div key={c.key}>
            <div className="mb-1 flex items-baseline justify-between gap-2">
              <label
                htmlFor={`w${i + 1}`}
                className="text-xs font-medium text-slate-700"
              >
                {c.label}
              </label>
              <span className="text-[11px] font-semibold text-emerald-700">
                {total ? Math.round((weights[i] / total) * 100) : 0}%
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min={0}
                max={50}
                step={5}
                value={weights[i]}
                onChange={(e) => {
                  const next = [...weights];
                  next[i] = Number(e.target.value);
                  setWeights(next);
                }}
                className="h-1.5 w-full cursor-pointer accent-emerald-600"
              />
              <input
                id={`w${i + 1}`}
                type="number"
                name={`w${i + 1}`}
                min={0}
                max={100}
                value={weights[i]}
                onChange={(e) => {
                  const next = [...weights];
                  next[i] = Math.max(0, Math.min(100, Number(e.target.value) || 0));
                  setWeights(next);
                }}
                className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-center text-xs text-slate-700 outline-none focus:border-emerald-400"
              />
            </div>
            <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
              {c.type === "benefit" ? "Benefit" : "Cost"} · {c.deskripsi}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
        <button className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700">
          <IconRank className="h-3.5 w-3.5" />
          Hitung ulang prioritas
        </button>
        <a
          href="/prioritas"
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          Bobot default
        </a>
        <p className="ml-auto text-[11px] text-slate-400">
          Total bobot: {total} (dinormalisasi otomatis)
        </p>
      </div>
    </form>
  );
}
