"use client";

import { useActionState } from "react";
import { prediksiAction, type PrediksiState } from "@/app/actions";
import { FAKTOR_PENAPISAN, FAKTOR_SASARAN, FITUR_MODEL } from "@/lib/types";
import { Badge } from "./ui";
import { IconCheck } from "./icons";

const initial: PrediksiState = { status: "idle" };

function CheckGroup({
  title,
  items,
  prefix,
}: {
  title: string;
  items: readonly { key: string; label: string }[];
  prefix: string;
}) {
  return (
    <div>
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {title}
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {items.map((item) => (
          <label
            key={item.key}
            className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50/40"
          >
            <input
              type="checkbox"
              name={item.key}
              className="mt-0.5 h-3.5 w-3.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span>
              <span className="font-medium text-slate-700">{prefix}</span>{" "}
              {item.label}
            </span>
          </label>
        ))}
      </div>
    </div>
  );
}

export function ScreeningForm() {
  const [state, action, pending] = useActionState(prediksiAction, initial);

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <form action={action} className="lg:col-span-3">
        <div className="space-y-4">
          <CheckGroup
            title="Faktor penapisan"
            items={FAKTOR_PENAPISAN}
            prefix=""
          />
          <CheckGroup
            title="Sasaran keluarga"
            items={FAKTOR_SASARAN}
            prefix=""
          />
        </div>
        <div className="mt-4 flex items-center gap-3">
          <button
            disabled={pending}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
          >
            {pending ? "Menghitung…" : "Prediksi status risiko"}
          </button>
          <input
            type="reset"
            value="Bersihkan"
            className="cursor-pointer rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
          />
        </div>
      </form>

      <div className="lg:col-span-2">
        {state.status === "ok" ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
              Hasil klasifikasi
            </p>
            <div className="mt-2 rounded-xl bg-white p-4 ring-1 ring-slate-200">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-slate-500">C4.5</p>
                <Badge tone={state.c45 === "V" ? "rose" : "emerald"}>
                  {state.c45 === "V" ? "Berisiko" : "Tidak berisiko"}
                </Badge>
              </div>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {Math.round((state.c45Confidence ?? 0) * 100)}%
                <span className="ml-1 text-xs font-medium text-slate-400">
                  keyakinan
                </span>
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${
                    state.c45 === "V" ? "bg-rose-500" : "bg-emerald-500"
                  }`}
                  style={{
                    width: `${Math.round((state.c45Confidence ?? 0) * 100)}%`,
                  }}
                />
              </div>
            </div>

            <div className="mt-3 rounded-xl bg-white p-3 ring-1 ring-slate-200">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-medium text-slate-500">
                  Naive Bayes (pembanding)
                </p>
                <p className="text-xs font-semibold text-slate-700">
                  {state.nb === "V" ? "Berisiko" : "Tidak berisiko"} ·{" "}
                  {Math.round((state.nbProbability ?? 0) * 100)}%
                </p>
              </div>
            </div>

            {state.path && state.path.length > 0 && (
              <div className="mt-3">
                <p className="text-[11px] font-semibold text-slate-500">
                  Jalur keputusan
                </p>
                <ol className="mt-1 space-y-1">
                  {state.path.map((step, i) => (
                    <li
                      key={`${step.feature}-${i}`}
                      className="flex items-center gap-1.5 text-[11px] text-slate-600"
                    >
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-100 text-[9px] font-bold text-emerald-700">
                        <IconCheck className="h-2.5 w-2.5" />
                      </span>
                      {FITUR_MODEL.find((f) => f.key === step.feature)?.label ??
                        step.feature}{" "}
                      <span className="font-semibold text-slate-700">
                        {step.value === "V" ? "= Ya" : "= Tidak"}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {state.faktorAktif && state.faktorAktif.length > 0 && (
              <div className="mt-3">
                <p className="text-[11px] font-semibold text-slate-500">
                  Rekomendasi awal
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                  Prioritaskan pendampingan untuk faktor:{" "}
                  {state.faktorAktif.join(", ")}. Tindak lanjut dapat berupa KIE
                  gizi, KB, sanitasi, atau rujukan ke puskesmas.
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-4">
            <p className="text-xs font-semibold text-slate-600">
              Coba skrining keluarga baru
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
              Centang variabel yang terpenuhi, lalu tekan prediksi. Model C4.5
              akan menampilkan status risiko beserta jalur keputusannya,
              sedangkan Naive Bayes menjadi pembanding.
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
              Hasil prediksi adalah alat bantu, bukan pengganti verifikasi
              petugas di lapangan.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
