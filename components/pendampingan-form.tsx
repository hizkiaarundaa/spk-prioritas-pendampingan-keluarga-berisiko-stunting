"use client";

import { useActionState } from "react";
import {
  simpanPendampingan,
  type PendampinganState,
} from "@/app/actions";
import { PENDAMPINGAN_LABEL } from "@/lib/types";
import { Badge } from "./ui";
import { IconCheck } from "./icons";

const initial: PendampinganState = { status: "idle" };

export function PendampinganForm({
  keluargaId,
  nama,
  wilayah,
  faktor,
  rekomendasi,
}: {
  keluargaId: number;
  nama: string;
  wilayah: string;
  faktor: string[];
  rekomendasi: string;
}) {
  const [state, action, pending] = useActionState(
    simpanPendampingan,
    initial
  );

  const hariIni = new Date().toISOString().slice(0, 10);

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      <div className="lg:col-span-2">
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            Keluarga sasaran
          </p>
          <p className="mt-1 text-sm font-semibold text-slate-900">{nama}</p>
          <p className="text-xs text-slate-500">{wilayah}</p>
          <div className="mt-3 flex flex-wrap gap-1">
            {faktor.length ? (
              faktor.map((f) => (
                <Badge key={f} tone="rose">
                  {f}
                </Badge>
              ))
            ) : (
              <span className="text-[11px] text-slate-400">
                Tidak ada faktor penapisan
              </span>
            )}
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
            Rekomendasi:{" "}
            <span className="font-medium text-slate-700">{rekomendasi}</span>
          </p>
        </div>
      </div>

      <form action={action} className="space-y-3 lg:col-span-3">
        <input type="hidden" name="keluargaId" value={keluargaId} />
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-slate-500">
              Tanggal pendampingan
            </span>
            <input
              type="date"
              name="tanggal"
              defaultValue={hariIni}
              required
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700 outline-none focus:border-emerald-400"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-slate-500">
              Jenis pendampingan
            </span>
            <select
              name="jenis"
              required
              defaultValue="1"
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-emerald-400"
            >
              {Object.entries(PENDAMPINGAN_LABEL)
                .filter(([kode]) => kode !== "8")
                .map(([kode, label]) => (
                  <option key={kode} value={kode}>
                    {label}
                  </option>
                ))}
            </select>
          </label>
        </div>
        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold text-slate-500">
            Petugas / pendamping
          </span>
          <input
            name="petugas"
            required
            placeholder="Nama PKB/PLKB/TPK"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700 outline-none focus:border-emerald-400"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold text-slate-500">
            Catatan (opsional)
          </span>
          <textarea
            name="catatan"
            rows={3}
            placeholder="Hasil kunjungan, kebutuhan keluarga, atau rencana tindak lanjut…"
            className="w-full resize-none rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700 outline-none focus:border-emerald-400"
          />
        </label>

        <div className="flex items-center gap-3">
          <button
            disabled={pending}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
          >
            <IconCheck className="h-3.5 w-3.5" />
            {pending ? "Menyimpan…" : "Simpan pendampingan"}
          </button>
          {state.status === "ok" && (
            <p className="text-[11px] font-medium text-emerald-700">
              {state.message}
            </p>
          )}
          {state.status === "error" && (
            <p className="text-[11px] font-medium text-rose-600">
              {state.message}
            </p>
          )}
        </div>
      </form>
    </div>
  );
}
