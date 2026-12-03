import Link from "next/link";
import { getAllKeluarga } from "@/lib/db";
import { computeSaw, parseWeights, weightsToQuery } from "@/lib/saw";
import { maskName, nf } from "@/lib/format";
import { programUntukFaktor, faktorAktif } from "@/lib/rule";
import { peringkatLabel } from "@/lib/types";
import {
  Badge,
  Bar,
  Card,
  EmptyState,
  FactorChips,
  PageHeader,
  PrioritasBadge,
  SectionHeader,
  StatCard,
} from "@/components/ui";
import { BobotForm } from "@/components/bobot-form";
import {
  IconArrowRight,
  IconDownload,
  IconInfo,
  IconRank,
} from "@/components/icons";

export const dynamic = "force-dynamic";

const PER_PAGE = 30;

function one(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function PrioritasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const criteria = parseWeights(params);
  const page = Math.max(1, Number(one(params.page)) || 1);
  const tier = one(params.tier);
  const desa = one(params.desa);
  const detailId = Number(one(params.detail));
  const real = one(params.real) === "1";
  const nama = (kepala: string) => (real ? kepala : maskName(kepala));

  const rows = getAllKeluarga();
  const risiko = rows.filter((r) => r.kategori === "V");
  const saw = computeSaw(risiko, criteria);

  const filtered = saw.items.filter((item) => {
    if (tier && item.tier !== tier) return false;
    if (desa && item.keluarga.desa !== desa) return false;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PER_PAGE;
  const shown = filtered.slice(start, start + PER_PAGE);

  const detail = Number.isFinite(detailId)
    ? saw.items.find((i) => i.keluarga.id === detailId)
    : undefined;

  const query = weightsToQuery(criteria);

  function hrefWith(overrides: Record<string, string | number | undefined>) {
    const sp = new URLSearchParams(query);
    if (real) sp.set("real", "1");
    if (tier) sp.set("tier", tier);
    if (desa) sp.set("desa", desa);
    for (const [k, v] of Object.entries(overrides)) {
      if (v === undefined || v === "") sp.delete(k);
      else sp.set(k, String(v));
    }
    return `/prioritas?${sp.toString()}`;
  }

  const desaList = [...new Set(risiko.map((r) => r.desa))].sort();
  const totalBobot = criteria.reduce((s, c) => s + c.weight, 0);

  return (
    <div>
      <PageHeader
        eyebrow="Perangkingan · SAW"
        title="Prioritas Pendampingan Keluarga"
        description="Simple Additive Weighting merangking 326 keluarga berisiko berdasarkan enam kriteria. Bobot dapat diubah dan dihitung ulang secara langsung."
      >
        <Link
          href={hrefWith({ real: real ? undefined : "1" })}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          {real ? "Sembunyikan nama" : "Tampilkan nama asli"}
        </Link>
        <Link
          href={`/api/export/prioritas?${query}${real ? "&real=1" : ""}`}
          className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
        >
          <IconDownload className="h-3.5 w-3.5" />
          Unduh peringkat (CSV)
        </Link>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Keluarga dirangking"
          value={nf.format(risiko.length)}
          note="Hanya kategori berisiko (V)"
          tone="rose"
          icon={<IconRank className="h-5 w-5" />}
        />
        <StatCard
          label="Prioritas tinggi"
          value={nf.format(saw.tiers.Tinggi)}
          note="20% teratas"
          tone="emerald"
        />
        <StatCard
          label="Rentang skor"
          value={`${saw.minScore.toFixed(3)}–${saw.maxScore.toFixed(3)}`}
          note={`Total bobot ${totalBobot} (ternormalisasi)`}
          tone="sky"
        />
      </div>

      <Card className="mt-4">
        <SectionHeader
          title="Bobot kriteria"
          description="Ubah bobot untuk melihat sensitivitas peringkat. Bobot dinormalisasi otomatis agar totalnya 1."
          action={<Badge tone="slate">6 kriteria</Badge>}
        />
        <div className="px-5 py-4">
          <BobotForm initial={criteria} />
        </div>
      </Card>

      {detail && (
        <Card className="mt-4 overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Detail peringkat #{detail.rank}
              </p>
              <h2 className="mt-0.5 text-base font-semibold text-slate-900">
                {nama(detail.keluarga.kepala)}
              </h2>
              <p className="text-xs text-slate-500">
                {detail.keluarga.desa} · {detail.keluarga.rt} ·{" "}
                {detail.keluarga.dusun}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <PrioritasBadge tier={detail.tier} />
              <Link
                href={hrefWith({ detail: undefined })}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600"
              >
                Tutup
              </Link>
            </div>
          </div>

          <div className="grid gap-5 px-5 py-4 lg:grid-cols-5">
            <div className="lg:col-span-3">
              <p className="mb-2 text-[11px] font-semibold text-slate-500">
                Rincian perhitungan SAW
              </p>
              <div className="table-scroll overflow-x-auto">
                <table className="w-full min-w-[560px] text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-left text-[10px] uppercase tracking-wide text-slate-400">
                      <th className="py-2 pr-2 font-semibold">Kriteria</th>
                      <th className="px-2 py-2 text-right font-semibold">
                        Nilai
                      </th>
                      <th className="px-2 py-2 text-right font-semibold">
                        Normalisasi
                      </th>
                      <th className="px-2 py-2 text-right font-semibold">
                        Bobot
                      </th>
                      <th className="py-2 pl-2 text-right font-semibold">
                        Kontribusi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {saw.criteria.map((c) => (
                      <tr key={c.key}>
                        <td className="py-2 pr-2 text-slate-700">
                          {c.label}
                          <span className="ml-1 text-[10px] text-slate-400">
                            ({c.type})
                          </span>
                        </td>
                        <td className="px-2 py-2 text-right text-slate-600">
                          {detail.values[c.key]}
                        </td>
                        <td className="px-2 py-2 text-right text-slate-600">
                          {detail.normalized[c.key].toFixed(3)}
                        </td>
                        <td className="px-2 py-2 text-right text-slate-500">
                          {(totalBobot ? (c.weight / totalBobot) * 100 : 0).toFixed(0)}
                          %
                        </td>
                        <td className="py-2 pl-2 text-right font-semibold text-slate-800">
                          {detail.contributions[c.key].toFixed(4)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t border-slate-200">
                      <td
                        colSpan={4}
                        className="py-2 pr-2 text-right text-[11px] font-semibold text-slate-500"
                      >
                        Skor akhir SAW
                      </td>
                      <td className="py-2 pl-2 text-right text-sm font-bold text-emerald-700">
                        {detail.score.toFixed(4)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            <div className="lg:col-span-2">
              <p className="mb-2 text-[11px] font-semibold text-slate-500">
                Faktor & rekomendasi
              </p>
              <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                <div className="flex flex-wrap gap-1">
                  {faktorAktif(detail.keluarga).map((f) => (
                    <Badge key={f.key} tone="rose">
                      {f.label}
                    </Badge>
                  ))}
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-slate-600">
                  Peringkat kesejahteraan:{" "}
                  <span className="font-semibold">
                    {peringkatLabel(detail.keluarga.peringkat)}
                  </span>
                </p>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                  Rekomendasi program:{" "}
                  <span className="font-semibold">
                    {programUntukFaktor(
                      faktorAktif(detail.keluarga)[0]?.key ?? "jamban"
                    )}
                  </span>
                </p>
                <Link
                  href={`/pendampingan?keluarga=${detail.keluarga.id}`}
                  className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700"
                >
                  Catat pendampingan
                  <IconArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          </div>
        </Card>
      )}

      <Card className="mt-4 overflow-hidden">
        <SectionHeader
          title="Daftar peringkat"
          description="Klik detail untuk melihat rincian normalisasi dan kontribusi tiap kriteria."
          action={
            <div className="flex flex-wrap gap-1.5">
              <Link
                href={hrefWith({ tier: undefined, page: 1 })}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                  !tier
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 text-slate-600"
                }`}
              >
                Semua
              </Link>
              {(["Tinggi", "Sedang", "Rendah"] as const).map((t) => (
                <Link
                  key={t}
                  href={hrefWith({ tier: t, page: 1 })}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    tier === t
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 text-slate-600"
                  }`}
                >
                  {t} ({saw.tiers[t]})
                </Link>
              ))}
            </div>
          }
        />

        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-5 py-2.5">
          <span className="text-[11px] text-slate-400">Filter desa:</span>
          <Link
            href={hrefWith({ desa: undefined, page: 1 })}
            className={`text-[11px] font-medium ${
              !desa ? "text-emerald-700" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            Semua
          </Link>
          {desaList.map((d) => (
            <Link
              key={d}
              href={hrefWith({ desa: d, page: 1 })}
              className={`text-[11px] font-medium ${
                desa === d
                  ? "text-emerald-700"
                  : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {d}
            </Link>
          ))}
          <span className="ml-auto text-[11px] text-slate-400">
            {nf.format(filtered.length)} keluarga
          </span>
        </div>

        {shown.length === 0 ? (
          <EmptyState
            title="Tidak ada data pada filter ini"
            description="Ubah kelas prioritas atau desa."
          />
        ) : (
          <div className="table-scroll overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
                  <th className="w-12 px-5 py-2.5 font-semibold">Rank</th>
                  <th className="px-3 py-2.5 font-semibold">Kepala keluarga</th>
                  <th className="px-3 py-2.5 font-semibold">Wilayah</th>
                  <th className="px-3 py-2.5 font-semibold">Faktor</th>
                  <th className="w-[18%] px-3 py-2.5 font-semibold">Skor</th>
                  <th className="px-3 py-2.5 font-semibold">Kelas</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {shown.map((item) => (
                  <tr key={item.keluarga.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-2.5">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-lg text-[11px] font-bold ${
                          item.tier === "Tinggi"
                            ? "bg-rose-50 text-rose-700"
                            : item.tier === "Sedang"
                              ? "bg-amber-50 text-amber-700"
                              : "bg-sky-50 text-sky-700"
                        }`}
                      >
                        {item.rank}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="text-xs font-semibold text-slate-800">
                        {nama(item.keluarga.kepala)}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {item.values.faktor} faktor · peringkat{" "}
                        {peringkatLabel(item.keluarga.peringkat)}
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-500">
                      {item.keluarga.desa}
                      <span className="block text-[10px] text-slate-400">
                        {item.keluarga.rt} · {item.keluarga.dusun}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <FactorChips keluarga={item.keluarga} max={3} />
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <Bar
                          value={item.score}
                          max={saw.maxScore || 1}
                          tone={item.tier === "Tinggi" ? "rose" : item.tier === "Sedang" ? "amber" : "sky"}
                          height="h-1.5"
                        />
                        <span className="w-10 text-right text-[11px] font-semibold text-slate-600">
                          {item.score.toFixed(3)}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <PrioritasBadge tier={item.tier} />
                    </td>
                    <td className="px-5 py-2.5 text-right">
                      <Link
                        href={hrefWith({ detail: item.keluarga.id })}
                        className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800"
                      >
                        Detail
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs">
          <p className="text-slate-400">
            Halaman {safePage} dari {totalPages} · {nf.format(filtered.length)}{" "}
            keluarga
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
        <IconInfo className="mt-0.5 h-3 w-3 shrink-0" />
        Peringkat kesejahteraan 0 (belum teridentifikasi) diperlakukan sebagai 1
        agar keluarga paling rentan tetap diprioritaskan. Bobot awal 30-20-15-10-15-10
        dapat divalidasi bersama PKB/puskesmas.
      </p>
    </div>
  );
}
