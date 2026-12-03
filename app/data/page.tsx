import Link from "next/link";
import { getAllKeluarga, getKeluargaById, getKeluargaSudahDidampingi } from "@/lib/db";
import { getModelBundle, toDataRow, featureLabel } from "@/lib/model";
import { predictTree } from "@/lib/c45";
import { faktorAktif, jumlahFaktor, programUntukFaktor } from "@/lib/rule";
import { maskKKI, maskName, nf, tanggalIndo } from "@/lib/format";
import {
  belumDidampingi,
  pendampinganLabel,
  peringkatLabel,
} from "@/lib/types";
import {
  Badge,
  Card,
  EmptyState,
  FactorChips,
  KategoriBadge,
  PageHeader,
} from "@/components/ui";
import { IconAlert, IconArrowRight, IconSearch, IconShield } from "@/components/icons";

export const dynamic = "force-dynamic";

const PER_PAGE = 20;

function one(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function DataPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const desa = one(params.desa);
  const kategori = one(params.kategori);
  const q = one(params.q).trim().toLowerCase();
  const page = Math.max(1, Number(one(params.page)) || 1);
  const real = one(params.real) === "1";
  const detailId = Number(one(params.detail));
  const belum = one(params.belum) === "1";

  const all = getAllKeluarga();
  const logSet = getKeluargaSudahDidampingi();
  const model = getModelBundle();

  const filtered = all.filter((row) => {
    if (desa && row.desa !== desa) return false;
    if (kategori && row.kategori !== kategori) return false;
    if (belum && !(row.kategori === "V" && belumDidampingi(row.pendampingan) && !logSet.has(row.id)))
      return false;
    if (q) {
      const haystack = `${row.kepala} ${row.istri} ${row.kki} ${row.rt} ${row.dusun}`.toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PER_PAGE;
  const rows = filtered.slice(start, start + PER_PAGE);

  const detail = Number.isFinite(detailId) && detailId > 0 ? getKeluargaById(detailId) : null;

  const desaList = [...new Set(all.map((r) => r.desa))].sort();

  function hrefWith(overrides: Record<string, string | number | undefined>) {
    const sp = new URLSearchParams();
    const base: Record<string, string> = {
      desa,
      kategori,
      q: one(params.q),
      belum: belum ? "1" : "",
      real: real ? "1" : "",
    };
    for (const [k, v] of Object.entries(base)) if (v) sp.set(k, v);
    for (const [k, v] of Object.entries(overrides)) {
      if (v === undefined || v === "") sp.delete(k);
      else sp.set(k, String(v));
    }
    return `/data?${sp.toString()}`;
  }

  return (
    <div>
      <PageHeader
        eyebrow="Basis data"
        title="Data Keluarga Sasaran"
        description="949 keluarga hasil verifikasi dan validasi TPK/PKB. Gunakan filter untuk menelusuri keluarga per desa, kategori risiko, atau status pendampingan."
      >
        <Link
          href={hrefWith({ real: real ? "" : "1" })}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          <IconShield className="h-3.5 w-3.5" />
          {real ? "Sembunyikan nama asli" : "Tampilkan nama asli"}
        </Link>
        <Link
          href="/api/export/data"
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          Unduh CSV
        </Link>
      </PageHeader>

      <Card className="mb-4 p-4">
        <form className="flex flex-wrap items-end gap-3" method="get">
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-slate-500">
              Cari nama / KKI
            </span>
            <div className="relative">
              <IconSearch className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
              <input
                name="q"
                defaultValue={one(params.q)}
                placeholder="Nama kepala keluarga…"
                className="w-60 rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-700 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100"
              />
            </div>
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-slate-500">
              Desa
            </span>
            <select
              name="desa"
              defaultValue={desa}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-emerald-400"
            >
              <option value="">Semua desa</option>
              {desaList.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-slate-500">
              Kategori
            </span>
            <select
              name="kategori"
              defaultValue={kategori}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-emerald-400"
            >
              <option value="">Semua</option>
              <option value="V">Berisiko</option>
              <option value="X">Tidak berisiko</option>
            </select>
          </label>
          <label className="flex items-center gap-2 pb-2 text-xs text-slate-600">
            <input
              type="checkbox"
              name="belum"
              value="1"
              defaultChecked={belum}
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-600"
            />
            Belum didampingi
          </label>
          {real && <input type="hidden" name="real" value="1" />}
          <button className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800">
            Terapkan
          </button>
          <Link
            href="/data"
            className="px-2 py-2 text-xs font-medium text-slate-500 hover:text-slate-700"
          >
            Reset
          </Link>
        </form>
      </Card>

      {detail && (
        <Card className="mb-4 overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Detail keluarga
              </p>
              <h2 className="mt-0.5 text-base font-semibold text-slate-900">
                {real ? detail.kepala : maskName(detail.kepala)}
              </h2>
              <p className="text-xs text-slate-500">
                {detail.desa} · {detail.rt} · {detail.dusun} · KKI{" "}
                {real ? detail.kki : maskKKI(detail.kki)}
              </p>
            </div>
            <div className="flex gap-2">
              <KategoriBadge kategori={detail.kategori} />
              <Link
                href={hrefWith({ detail: undefined })}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600"
              >
                Tutup
              </Link>
            </div>
          </div>
          <div className="grid gap-5 px-5 py-4 md:grid-cols-3">
            <div>
              <p className="text-[11px] font-semibold text-slate-500">
                Faktor penapisan
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {faktorAktif(detail).length ? (
                  faktorAktif(detail).map((f) => (
                    <Badge key={f.key} tone="rose">
                      {f.label}
                    </Badge>
                  ))
                ) : (
                  <span className="text-xs text-slate-400">
                    Tidak ada faktor terpenuhi
                  </span>
                )}
              </div>
              <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
                Rekomendasi program:{" "}
                <span className="font-medium text-slate-700">
                  {programUntukFaktor(faktorAktif(detail)[0]?.key ?? "jamban")}
                </span>
              </p>
            </div>
            <div className="space-y-1.5 text-xs text-slate-600">
              <p>
                Nama istri:{" "}
                <span className="font-medium text-slate-800">
                  {real ? detail.istri : maskName(detail.istri || "-")}
                </span>
              </p>
              <p>
                Baduta 0–23 bln:{" "}
                <span className="font-medium">{detail.anak023 === "V" ? "Ya" : "Tidak"}</span>
                {" · "}Balita 24–59 bln:{" "}
                <span className="font-medium">{detail.anak2459 === "V" ? "Ya" : "Tidak"}</span>
              </p>
              <p>
                PUS hamil:{" "}
                <span className="font-medium">{detail.pusHamil === "V" ? "Ya" : "Tidak"}</span>
                {" · "}Peringkat kesejahteraan:{" "}
                <span className="font-medium">{peringkatLabel(detail.peringkat)}</span>
              </p>
              <p>
                Pendampingan diterima:{" "}
                <span className="font-medium">
                  {pendampinganLabel(detail.pendampingan)}
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold text-slate-500">
                Hasil prediksi C4.5
              </p>
              {(() => {
                const pred = predictTree(model.tree, toDataRow(detail));
                return (
                  <div className="mt-1">
                    <p className="text-sm font-bold text-slate-800">
                      {pred.label === "V" ? "Berisiko" : "Tidak berisiko"}{" "}
                      <span className="text-xs font-medium text-slate-500">
                        ({Math.round(pred.confidence * 100)}%)
                      </span>
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                      {pred.path.length
                        ? `Jalur: ${pred.path
                            .map(
                              (p) =>
                                `${featureLabel(p.feature)} = ${
                                  p.value === "V" ? "Ya" : "Tidak"
                                }`
                            )
                            .join(" → ")}`
                        : "Langsung diklasifikasikan pada daun."}
                    </p>
                  </div>
                );
              })()}
              {detail.kategori === "V" && (
                <Link
                  href={`/pendampingan?keluarga=${detail.id}`}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700"
                >
                  Catat pendampingan
                  <IconArrowRight className="h-3 w-3" />
                </Link>
              )}
            </div>
          </div>
        </Card>
      )}

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3">
          <p className="text-xs text-slate-500">
            Menampilkan{" "}
            <span className="font-semibold text-slate-700">
              {filtered.length ? start + 1 : 0}–{Math.min(start + PER_PAGE, filtered.length)}
            </span>{" "}
            dari{" "}
            <span className="font-semibold text-slate-700">{nf.format(filtered.length)}</span>{" "}
            keluarga
          </p>
          <div className="flex items-center gap-1.5">
            {!real && (
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <IconShield className="h-3 w-3" /> Nama disamarkan
              </span>
            )}
            <Badge tone="slate">{nf.format(all.length)} total</Badge>
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            title="Tidak ada keluarga yang cocok"
            description="Coba ubah kata kunci atau filter desa/kategori."
          />
        ) : (
          <div className="table-scroll overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
                  <th className="px-4 py-2.5 font-semibold">Keluarga</th>
                  <th className="px-3 py-2.5 font-semibold">Wilayah</th>
                  <th className="px-3 py-2.5 font-semibold">Sasaran</th>
                  <th className="px-3 py-2.5 font-semibold">Faktor risiko</th>
                  <th className="px-3 py-2.5 font-semibold">Kategori</th>
                  <th className="px-3 py-2.5 font-semibold">Pendampingan</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {rows.map((row) => {
                  const pred = predictTree(model.tree, toDataRow(row));
                  return (
                    <tr key={row.id} className="align-top hover:bg-slate-50/60">
                      <td className="px-4 py-2.5">
                        <p className="text-xs font-semibold text-slate-800">
                          {real ? row.kepala : maskName(row.kepala)}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          KK {real ? row.kki : maskKKI(row.kki)}
                        </p>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-500">
                        {row.desa}
                        <span className="block text-[10px] text-slate-400">
                          {row.rt} · {row.dusun}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-[11px] text-slate-500">
                        <div className="flex flex-wrap gap-1">
                          {row.anak023 === "V" && <Badge tone="violet">Baduta</Badge>}
                          {row.anak2459 === "V" && <Badge tone="sky">Balita</Badge>}
                          {row.pusHamil === "V" && <Badge tone="amber">Hamil</Badge>}
                          {row.anak023 !== "V" &&
                            row.anak2459 !== "V" &&
                            row.pusHamil !== "V" && <span className="text-slate-300">—</span>}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <FactorChips keluarga={row} max={3} />
                        <p className="mt-1 text-[10px] text-slate-400">
                          {jumlahFaktor(row)} faktor · C4.5:{" "}
                          {pred.label === "V" ? "berisiko" : "tidak"}
                        </p>
                      </td>
                      <td className="px-3 py-2.5">
                        <KategoriBadge kategori={row.kategori} />
                      </td>
                      <td className="px-3 py-2.5 text-[11px] text-slate-500">
                        {pendampinganLabel(row.pendampingan)}
                        {logSet.has(row.id) && (
                          <span className="mt-1 block">
                            <Badge tone="emerald">Sudah ada catatan</Badge>
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Link
                          href={hrefWith({ detail: row.id })}
                          className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800"
                        >
                          Detail
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs">
          <p className="text-slate-400">
            Halaman {safePage} dari {totalPages}
          </p>
          <div className="flex gap-2">
            {safePage > 1 ? (
              <Link
                href={hrefWith({ page: safePage - 1 })}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-slate-600 hover:bg-slate-50"
              >
                Sebelumnya
              </Link>
            ) : (
              <span className="rounded-lg border border-slate-100 px-2.5 py-1.5 text-slate-300">
                Sebelumnya
              </span>
            )}
            {safePage < totalPages ? (
              <Link
                href={hrefWith({ page: safePage + 1 })}
                className="rounded-lg border border-slate-200 px-2.5 py-1.5 font-medium text-slate-600 hover:bg-slate-50"
              >
                Berikutnya
              </Link>
            ) : (
              <span className="rounded-lg border border-slate-100 px-2.5 py-1.5 text-slate-300">
                Berikutnya
              </span>
            )}
          </div>
        </div>
      </Card>

      <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-400">
        <IconAlert className="mt-0.5 h-3 w-3 shrink-0" />
        Data asli bersifat rahasia. Nama dan nomor KK ditampilkan dalam bentuk
        samaran; gunakan tombol “Tampilkan nama asli” hanya untuk keperluan
        verifikasi internal.
      </p>
    </div>
  );
}
