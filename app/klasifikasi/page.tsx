import Link from "next/link";
import { getModelBundle, featureLabel } from "@/lib/model";
import type { Metrics } from "@/lib/c45";
import { maskName, nf } from "@/lib/format";
import { aturanBkkbn } from "@/lib/rule";
import { FAKTOR_PENAPISAN, FAKTOR_SASARAN } from "@/lib/types";
import {
  Badge,
  Bar,
  Card,
  PageHeader,
  SectionHeader,
  StatCard,
} from "@/components/ui";
import { TreeView } from "@/components/tree-view";
import { ScreeningForm } from "@/components/screening-form";
import { IconAlert, IconInfo, IconTree } from "@/components/icons";

export const dynamic = "force-dynamic";

function pct(n: number, digits = 2) {
  return `${(n * 100).toFixed(digits).replace(".", ",")}%`;
}

function ConfusionMatrix({
  metrics,
  judul,
}: {
  metrics: Metrics;
  judul: string;
}) {
  const { tp, fp, fn, tn } = metrics.confusion;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-700">{judul}</p>
        <Badge tone={judul.includes("C4.5") ? "emerald" : "slate"}>
          akurasi {pct(metrics.accuracy)}
        </Badge>
      </div>
      <div className="overflow-hidden rounded-xl border border-slate-200">
        <table className="w-full text-center text-xs">
          <thead>
            <tr className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400">
              <th className="px-2 py-1.5 text-left font-semibold">Aktual</th>
              <th className="px-2 py-1.5 font-semibold">Prediksi V</th>
              <th className="px-2 py-1.5 font-semibold">Prediksi X</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            <tr>
              <td className="px-2 py-2 text-left font-medium text-slate-600">
                Berisiko (V)
              </td>
              <td className="bg-rose-50/70 px-2 py-2 font-bold text-rose-700">
                {nf.format(tp)}
                <span className="block text-[9px] font-normal text-rose-500">
                  true positive
                </span>
              </td>
              <td className="px-2 py-2 text-slate-500">
                {nf.format(fn)}
                <span className="block text-[9px] text-slate-400">
                  false negative
                </span>
              </td>
            </tr>
            <tr>
              <td className="px-2 py-2 text-left font-medium text-slate-600">
                Tidak (X)
              </td>
              <td className="px-2 py-2 text-slate-500">
                {nf.format(fp)}
                <span className="block text-[9px] text-slate-400">
                  false positive
                </span>
              </td>
              <td className="bg-emerald-50/70 px-2 py-2 font-bold text-emerald-700">
                {nf.format(tn)}
                <span className="block text-[9px] font-normal text-emerald-500">
                  true negative
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default async function KlasifikasiPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const realParam = params.real;
  const real = (Array.isArray(realParam) ? realParam[0] : realParam) === "1";
  const model = getModelBundle();
  const c45 = model.metricsC45;
  const nb = model.metricsNB;
  const aturanUtama = model.rules.filter((r) => r.label === "V");

  const metrik = [
    { label: "Akurasi", a: c45.accuracy, b: nb.accuracy },
    { label: "Presisi", a: c45.precision, b: nb.precision },
    { label: "Recall", a: c45.recall, b: nb.recall },
    { label: "F1-score", a: c45.f1, b: nb.f1 },
  ];

  return (
    <div>
      <PageHeader
        eyebrow="Klasifikasi · C4.5"
        title="Model Skrining Keluarga Berisiko"
        description="Pohon keputusan dilatih pada 949 keluarga mitra dan dievaluasi dengan stratified 5-fold cross-validation. Naive Bayes ditampilkan sebagai pembanding."
      >
        <Badge tone="emerald">
          <IconTree className="h-3 w-3" /> 10 fitur · 2 kelas
        </Badge>
        <Badge tone="slate">
          {nf.format(model.jumlahKeluarga)} data latih
        </Badge>
        <Link
          href={`/klasifikasi${real ? "" : "?real=1"}`}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
        >
          {real ? "Sembunyikan nama" : "Tampilkan nama asli"}
        </Link>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Akurasi C4.5"
          value={pct(c45.accuracy)}
          note={`Naive Bayes ${pct(nb.accuracy)}`}
          tone="emerald"
        />
        <StatCard
          label="Presisi"
          value={pct(c45.precision)}
          note="Dari yang diprediksi berisiko, berapa yang benar"
          tone="sky"
        />
        <StatCard
          label="Recall"
          value={pct(c45.recall)}
          note="Kemampuan menemukan seluruh keluarga berisiko"
          tone="amber"
        />
        <StatCard
          label="F1-score"
          value={pct(c45.f1)}
          note={`Macro F1 ${pct(c45.macroF1)}`}
          tone="violet"
        />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <SectionHeader
            title="Perbandingan model"
            description="Evaluasi pada lipatan uji yang sama agar adil."
            action={<Badge tone="slate">5-fold CV</Badge>}
          />
          <div className="table-scroll overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
                  <th className="px-5 py-2.5 font-semibold">Metrik</th>
                  <th className="px-3 py-2.5 text-right font-semibold">C4.5</th>
                  <th className="px-3 py-2.5 text-right font-semibold">
                    Naive Bayes
                  </th>
                  <th className="px-5 py-2.5 font-semibold">Selisih</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {metrik.map((m) => {
                  const selisih = m.a - m.b;
                  return (
                    <tr key={m.label}>
                      <td className="px-5 py-3 font-medium text-slate-700">
                        {m.label}
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-emerald-700">
                        {pct(m.a)}
                      </td>
                      <td className="px-3 py-3 text-right text-slate-600">
                        {pct(m.b)}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`text-xs font-semibold ${
                            selisih >= 0 ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          {selisih >= 0 ? "+" : ""}
                          {(selisih * 100).toFixed(2).replace(".", ",")} pp
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="grid gap-4 border-t border-slate-100 px-5 py-4 md:grid-cols-2">
            <ConfusionMatrix metrics={c45} judul="C4.5" />
            <ConfusionMatrix metrics={nb} judul="Naive Bayes" />
          </div>
        </Card>

        <Card>
          <SectionHeader
            title="Kontribusi fitur"
            description="Akumulasi gain ratio pada node pohon keputusan."
          />
          <div className="space-y-3 px-5 py-4">
            {model.importance.map((f) => (
              <div key={f.key}>
                <div className="mb-1 flex items-baseline justify-between gap-2">
                  <p className="text-[11px] font-medium text-slate-700">
                    {f.label}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    {(f.score * 100).toFixed(1)}%
                  </p>
                </div>
                <Bar value={f.score * 100} tone={f.score > 0.3 ? "emerald" : "sky"} height="h-1.5" />
              </div>
            ))}
          </div>
          <div className="mx-5 mb-4 flex items-start gap-2 rounded-xl border border-sky-100 bg-sky-50/70 p-3">
            <IconInfo className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-600" />
            <p className="text-[11px] leading-relaxed text-sky-800">
              C4.5 memilih atribut dengan information gain ratio tertinggi,
              sehingga pohon mudah dibaca dan dipertanggungjawabkan ke petugas.
            </p>
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <SectionHeader
            title="Pohon keputusan C4.5"
            description="Setiap cabang menunjukkan nilai atribut; daun menunjukkan kelas dan jumlah data."
          />
          <div className="px-5 py-4">
            <TreeView node={model.tree} />
          </div>
        </Card>

        <Card>
          <SectionHeader
            title="Aturan IF–THEN kategori berisiko"
            description="Aturan yang dapat dipakai petugas untuk skrining manual."
            action={<Badge tone="rose">{aturanUtama.length} aturan</Badge>}
          />
          <div className="table-scroll max-h-[520px] space-y-2 overflow-y-auto px-5 py-4">
            {aturanUtama.map((rule, i) => (
              <div
                key={i}
                className="rounded-xl border border-slate-100 bg-slate-50/60 p-3"
              >
                <p className="font-mono text-[11px] leading-relaxed text-slate-600">
                  <span className="font-semibold text-emerald-700">JIKA</span>{" "}
                  {rule.conditions.map((c, j) => (
                    <span key={j}>
                      {j > 0 && (
                        <span className="font-semibold text-slate-400"> DAN </span>
                      )}
                      {featureLabel(c.feature)}{" "}
                      <span className="font-semibold text-amber-700">
                        = {c.value === "V" ? "Ya" : "Tidak"}
                      </span>
                    </span>
                  ))}{" "}
                  <span className="font-semibold text-emerald-700">
                    MAKA berisiko
                  </span>
                </p>
                <p className="mt-1 text-[10px] text-slate-400">
                  n={rule.support} · keyakinan {(rule.confidence * 100).toFixed(1)}
                  %
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-4">
        <SectionHeader
          title="Skrining keluarga baru"
          description="Masukkan kondisi keluarga untuk memprediksi status risiko secara otomatis."
        />
        <div className="px-5 py-5">
          <ScreeningForm />
        </div>
      </Card>

      <Card className="mt-4">
        <SectionHeader
          title="Validasi data mitra"
          description="Empat keluarga memiliki label yang tidak sesuai aturan penapisan standar dan perlu diverifikasi ulang."
          action={<Badge tone="amber">{model.anomali.length} anomali</Badge>}
        />
        <div className="table-scroll overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
                <th className="px-5 py-2.5 font-semibold">Keluarga</th>
                <th className="px-3 py-2.5 font-semibold">Wilayah</th>
                <th className="px-3 py-2.5 font-semibold">Label mitra</th>
                <th className="px-3 py-2.5 font-semibold">Aturan penapisan</th>
                <th className="px-5 py-2.5 font-semibold">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {model.anomali.map((k) => (
                <tr key={k.id}>
                  <td className="px-5 py-2.5 text-xs font-medium text-slate-700">
                    {real ? k.kepala : maskName(k.kepala)}
                  </td>
                  <td className="px-3 py-2.5 text-xs text-slate-500">
                    {k.desa} · {k.rt}
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge tone={k.kategori === "V" ? "rose" : "emerald"}>
                      {k.kategori === "V" ? "Berisiko" : "Tidak"}
                    </Badge>
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge tone={aturanBkkbn(k) ? "rose" : "emerald"}>
                      {aturanBkkbn(k) ? "Berisiko" : "Tidak"}
                    </Badge>
                  </td>
                  <td className="px-5 py-2.5 text-[11px] text-slate-500">
                    Perlu konfirmasi petugas (kemungkinan override manual).
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="flex items-start gap-1.5 border-t border-slate-100 px-5 py-3 text-[11px] leading-relaxed text-slate-400">
          <IconAlert className="mt-0.5 h-3 w-3 shrink-0" />
          Daftar fitur: {[...FAKTOR_PENAPISAN, ...FAKTOR_SASARAN].map((f) => f.label).join("; ")}.
        </p>
      </Card>
    </div>
  );
}
