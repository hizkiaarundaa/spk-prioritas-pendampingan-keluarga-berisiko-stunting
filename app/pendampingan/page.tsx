import Link from "next/link";
import {
  getAllKeluarga,
  getKeluargaById,
  getKeluargaSudahDidampingi,
  getPendampingan,
} from "@/lib/db";
import { computeSaw } from "@/lib/saw";
import { faktorAktif, programUntukFaktor } from "@/lib/rule";
import { maskName, nf, tanggalIndo } from "@/lib/format";
import {
  belumDidampingi,
  pendampinganLabel,
} from "@/lib/types";
import {
  Badge,
  Card,
  EmptyState,
  FactorChips,
  KategoriBadge,
  PageHeader,
  PrioritasBadge,
  SectionHeader,
  StatCard,
} from "@/components/ui";
import { PendampinganForm } from "@/components/pendampingan-form";
import {
  IconArrowRight,
  IconCheck,
  IconClipboard,
  IconSearch,
} from "@/components/icons";

export const dynamic = "force-dynamic";

const PER_PAGE = 20;

function one(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

export default async function PendampinganPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const tab = one(params.tab) || "belum";
  const q = one(params.q).trim().toLowerCase();
  const page = Math.max(1, Number(one(params.page)) || 1);
  const keluargaId = Number(one(params.keluarga));
  const real = one(params.real) === "1";
  const nama = (kepala: string) => (real ? kepala : maskName(kepala));

  const rows = getAllKeluarga();
  const risiko = rows.filter((r) => r.kategori === "V");
  const logs = getPendampingan();
  const logSet = getKeluargaSudahDidampingi();
  const saw = computeSaw(risiko);
  const rankMap = new Map(saw.items.map((i) => [i.keluarga.id, i]));

  const sudah = risiko.filter(
    (r) => !belumDidampingi(r.pendampingan) || logSet.has(r.id)
  );
  const belum = risiko.filter(
    (r) => belumDidampingi(r.pendampingan) && !logSet.has(r.id)
  );

  const selected =
    Number.isFinite(keluargaId) && keluargaId > 0
      ? getKeluargaById(keluargaId)
      : null;

  let list =
    tab === "sudah" ? sudah : tab === "semua" ? risiko : belum;

  if (q) {
    list = list.filter((r) =>
      `${r.kepala} ${r.desa} ${r.rt} ${r.dusun}`.toLowerCase().includes(q)
    );
  }

  const totalPages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PER_PAGE;
  const shown = list.slice(start, start + PER_PAGE);

  function hrefWith(overrides: Record<string, string | number | undefined>) {
    const sp = new URLSearchParams();
    if (real) sp.set("real", "1");
    if (tab !== "belum") sp.set("tab", tab);
    if (q) sp.set("q", q);
    for (const [k, v] of Object.entries(overrides)) {
      if (v === undefined || v === "") sp.delete(k);
      else sp.set(k, String(v));
    }
    return `/pendampingan?${sp.toString()}`;
  }

  return (
    <div>
      <PageHeader
        eyebrow="Tindak lanjut"
        title="Pendampingan Keluarga"
        description="Catat kunjungan dan intervensi yang diberikan. Daftar ini menjadi bukti tindak lanjut atas hasil perangkingan SAW."
      >
        <Link
          href={hrefWith({ real: real ? undefined : "1", keluarga: undefined, page: 1 })}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          {real ? "Sembunyikan nama" : "Tampilkan nama asli"}
        </Link>
        <Link
          href="/prioritas"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
        >
          Lihat prioritas
          <IconArrowRight className="h-3.5 w-3.5" />
        </Link>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Keluarga berisiko"
          value={nf.format(risiko.length)}
          note="Sasaran pendampingan"
          tone="rose"
          icon={<IconClipboard className="h-5 w-5" />}
        />
        <StatCard
          label="Sudah didampingi"
          value={nf.format(sudah.length)}
          note={`${((sudah.length / Math.max(risiko.length, 1)) * 100).toFixed(0)}% dari sasaran`}
          tone="emerald"
          icon={<IconCheck className="h-5 w-5" />}
        />
        <StatCard
          label="Belum didampingi"
          value={nf.format(belum.length)}
          note="Prioritas tindak lanjut"
          tone="amber"
        />
        <StatCard
          label="Catatan baru"
          value={nf.format(logs.length)}
          note="Diinput melalui aplikasi"
          tone="sky"
        />
      </div>

      {selected && (
        <Card className="mt-4">
          <SectionHeader
            title="Form catatan pendampingan"
            description={`${selected.desa} · ${selected.rt} · ${selected.dusun}`}
            action={
              <div className="flex items-center gap-2">
                <KategoriBadge kategori={selected.kategori} />
                <Link
                  href={hrefWith({ keluarga: undefined })}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-600"
                >
                  Tutup
                </Link>
              </div>
            }
          />
          <div className="px-5 py-5">
            <PendampinganForm
              keluargaId={selected.id}
              nama={nama(selected.kepala)}
              wilayah={`${selected.desa} · ${selected.rt} · ${selected.dusun}`}
              faktor={faktorAktif(selected).map((f) => f.label)}
              rekomendasi={programUntukFaktor(
                faktorAktif(selected)[0]?.key ?? "jamban"
              )}
            />
          </div>
        </Card>
      )}

      <Card className="mt-4 overflow-hidden">
        <SectionHeader
          title="Daftar keluarga"
          description="Klik “Catat” untuk mengisi form pendampingan."
          action={
            <div className="flex gap-1.5">
              {[
                { key: "belum", label: `Belum (${belum.length})` },
                { key: "sudah", label: `Sudah (${sudah.length})` },
                { key: "semua", label: `Semua (${risiko.length})` },
              ].map((t) => (
                <Link
                  key={t.key}
                  href={hrefWith({ tab: t.key === "belum" ? undefined : t.key, page: 1 })}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    tab === t.key
                      ? "bg-slate-900 text-white"
                      : "border border-slate-200 text-slate-600"
                  }`}
                >
                  {t.label}
                </Link>
              ))}
            </div>
          }
        />

        <form
          method="get"
          action="/pendampingan"
          className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-5 py-3"
        >
          {tab !== "belum" && <input type="hidden" name="tab" value={tab} />}
          <div className="relative">
            <IconSearch className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-slate-400" />
            <input
              name="q"
              defaultValue={one(params.q)}
              placeholder="Cari nama atau desa…"
              className="w-56 rounded-lg border border-slate-200 py-2 pl-8 pr-3 text-xs text-slate-700 outline-none focus:border-emerald-400"
            />
          </div>
          <button className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800">
            Cari
          </button>
          <span className="ml-auto text-[11px] text-slate-400">
            {nf.format(list.length)} keluarga
          </span>
        </form>

        {shown.length === 0 ? (
          <EmptyState
            title="Tidak ada keluarga pada daftar ini"
            description="Semua keluarga berisiko sudah tercatat, atau filter terlalu sempit."
          />
        ) : (
          <div className="table-scroll overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
                  <th className="px-5 py-2.5 font-semibold">Keluarga</th>
                  <th className="px-3 py-2.5 font-semibold">Wilayah</th>
                  <th className="px-3 py-2.5 font-semibold">Faktor</th>
                  <th className="px-3 py-2.5 font-semibold">Prioritas</th>
                  <th className="px-3 py-2.5 font-semibold">Status</th>
                  <th className="px-5 py-2.5 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {shown.map((row) => {
                  const rank = rankMap.get(row.id);
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/60">
                      <td className="px-5 py-2.5">
                        <p className="text-xs font-semibold text-slate-800">
                          {nama(row.kepala)}
                        </p>
                        <p className="text-[10px] text-slate-400">
                          {rank ? `Peringkat #${rank.rank}` : "—"}
                        </p>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-slate-500">
                        {row.desa}
                        <span className="block text-[10px] text-slate-400">
                          {row.rt} · {row.dusun}
                        </span>
                      </td>
                      <td className="px-3 py-2.5">
                        <FactorChips keluarga={row} max={3} />
                      </td>
                      <td className="px-3 py-2.5">
                        {rank ? (
                          <PrioritasBadge tier={rank.tier} />
                        ) : (
                          <span className="text-[11px] text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-[11px] text-slate-500">
                        {pendampinganLabel(row.pendampingan)}
                        {logSet.has(row.id) && (
                          <span className="mt-1 block">
                            <Badge tone="emerald">Ada catatan baru</Badge>
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-2.5 text-right">
                        <Link
                          href={hrefWith({ keluarga: row.id })}
                          className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800"
                        >
                          Catat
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

      <Card className="mt-4 overflow-hidden">
        <SectionHeader
          title="Riwayat catatan pendampingan"
          description="Catatan yang diinput melalui aplikasi, terbaru di atas."
          action={<Badge tone="slate">{logs.length} catatan</Badge>}
        />
        {logs.length === 0 ? (
          <EmptyState
            title="Belum ada catatan"
            description="Pilih salah satu keluarga pada daftar di atas untuk mulai mencatat."
          />
        ) : (
          <div className="table-scroll overflow-x-auto">
            <table className="w-full min-w-[800px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
                  <th className="px-5 py-2.5 font-semibold">Tanggal</th>
                  <th className="px-3 py-2.5 font-semibold">Keluarga</th>
                  <th className="px-3 py-2.5 font-semibold">Jenis</th>
                  <th className="px-3 py-2.5 font-semibold">Petugas</th>
                  <th className="px-5 py-2.5 font-semibold">Catatan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-5 py-2.5 text-xs text-slate-500">
                      {tanggalIndo(log.tanggal)}
                    </td>
                    <td className="px-3 py-2.5 text-xs font-medium text-slate-700">
                      {nama(log.kepala ?? "-")}
                      <span className="block text-[10px] font-normal text-slate-400">
                        {log.desa} · {log.rt}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-600">
                      {pendampinganLabel(log.jenis)}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-slate-600">
                      {log.petugas}
                    </td>
                    <td className="max-w-[320px] px-5 py-2.5 text-[11px] text-slate-500">
                      {log.catatan || "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
