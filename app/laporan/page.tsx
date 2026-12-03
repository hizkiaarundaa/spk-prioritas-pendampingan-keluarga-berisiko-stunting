import { getAllKeluarga, getKeluargaSudahDidampingi, getPendampingan } from "@/lib/db"
import { distribusiPendampingan, prevalensiFaktor, programPerDesa, rekapPerDesa, rekapPerRt } from "@/lib/analytics"
import { computeSaw } from "@/lib/saw"
import { getModelBundle } from "@/lib/model"
import { nf, persen } from "@/lib/format"
import { belumDidampingi } from "@/lib/types"
import { aturanBkkbn } from "@/lib/rule"
import { Badge, Bar, Card, PageHeader, SectionHeader } from "@/components/ui"
import { PrintButton } from "@/components/print-button"
import { IconDownload } from "@/components/icons"

export const dynamic = "force-dynamic"

export default function LaporanPage() {
	const rows = getAllKeluarga()
	const logs = getPendampingan()
	const logSet = getKeluargaSudahDidampingi()
	const risiko = rows.filter((r) => r.kategori === "V")
	const belum = risiko.filter((r) => belumDidampingi(r.pendampingan) && !logSet.has(r.id))
	const rekap = rekapPerDesa(rows, logSet)
	const faktor = prevalensiFaktor(rows)
	const program = programPerDesa(rows)
	const rts = rekapPerRt(rows)
	const distribusi = distribusiPendampingan(risiko)
	const saw = computeSaw(risiko)
	const model = getModelBundle()
	const anomali = rows.filter((k) => (k.kategori === "V") !== aturanBkkbn(k))

	const total = {
		total: rows.length,
		berisiko: risiko.length,
		belum: belum.length,
		sudah: risiko.length - belum.length
	}

	return (
		<div className="print-full">
			<div className="hidden print:mb-6 print:block">
				<p className="text-[10px] uppercase tracking-widest text-slate-500">Laporan Sistem Pendukung Keputusan</p>
				<h1 className="text-xl font-bold text-slate-900">Prioritas Pendampingan Keluarga Berisiko Stunting</h1>
				<p className="text-xs text-slate-600">
					Mitra: Dinas Pengendalian Penduduk dan Keluarga Berencana · Kecamatan Kotabunan · Semester 1 Tahun 2025
				</p>
				<hr className="mt-3 border-slate-300" />
			</div>

			<div className="no-print">
				<PageHeader
					eyebrow="Laporan"
					title="Laporan Prioritas Pendampingan"
					description="Rekapitulasi hasil penapisan, klasifikasi C4.5, perangkingan SAW, dan capaian tindak lanjut.">
					<PrintButton />
					<a
						href="/api/export/prioritas"
						className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700">
						<IconDownload className="h-3.5 w-3.5" />
						Unduh prioritas
					</a>
				</PageHeader>
			</div>

			<Card className="p-5 print:border-0 print:p-0 print:shadow-none">
				<h2 className="text-sm font-bold uppercase tracking-wide text-slate-800">Ringkasan Eksekutif</h2>
				<p className="mt-2 text-sm leading-relaxed text-slate-600">
					Dari <strong>{nf.format(total.total)} keluarga</strong> sasaran di <strong>4 desa</strong> Kabupaten Bolaang
					Mongondow Timur, sebanyak <strong>{nf.format(total.berisiko)} keluarga</strong> (
					{persen(total.berisiko, total.total)}) masuk kategori berisiko stunting. Sebanyak{" "}
					<strong>{nf.format(total.belum)} keluarga</strong> ({persen(total.belum, total.berisiko)} dari yang berisiko)
					belum menerima pendampingan, sehingga menjadi fokus utama tindak lanjut.
				</p>
				<p className="mt-2 text-sm leading-relaxed text-slate-600">
					Model C4.5 mencapai akurasi <strong>{(model.metricsC45.accuracy * 100).toFixed(2).replace(".", ",")}%</strong>{" "}
					pada validasi silang 5-fold, mengungguli Naive Bayes (
					{(model.metricsNB.accuracy * 100).toFixed(2).replace(".", ",")}%). Perangkingan SAW membagi keluarga berisiko
					menjadi <strong>{saw.tiers.Tinggi} prioritas tinggi</strong>, {saw.tiers.Sedang} sedang, dan{" "}
					{saw.tiers.Rendah} rendah.
				</p>
				<div className="mt-4 grid gap-3 sm:grid-cols-4">
					{[
						{ label: "Keluarga sasaran", value: total.total },
						{ label: "Berisiko", value: total.berisiko },
						{ label: "Belum didampingi", value: total.belum },
						{ label: "Sudah didampingi", value: total.sudah }
					].map((s) => (
						<div
							key={s.label}
							className="rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-2.5">
							<p className="text-[10px] uppercase tracking-wide text-slate-400">{s.label}</p>
							<p className="text-xl font-bold text-slate-800">{nf.format(s.value)}</p>
						</div>
					))}
				</div>
			</Card>

			<Card className="mt-4 overflow-hidden">
				<SectionHeader
					title="Rekapitulasi per desa"
					description="Perbandingan jumlah keluarga, kategori risiko, dan capaian pendampingan."
				/>
				<div className="table-scroll overflow-x-auto">
					<table className="w-full min-w-[760px] text-sm">
						<thead>
							<tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
								<th className="px-5 py-2.5 font-semibold">Desa</th>
								<th className="px-3 py-2.5 text-right font-semibold">RT</th>
								<th className="px-3 py-2.5 text-right font-semibold">Keluarga</th>
								<th className="px-3 py-2.5 text-right font-semibold">Berisiko</th>
								<th className="px-3 py-2.5 text-right font-semibold">%</th>
								<th className="px-3 py-2.5 text-right font-semibold">Belum didampingi</th>
								<th className="px-5 py-2.5 text-right font-semibold">% belum</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-slate-50">
							{rekap.map((d) => (
								<tr key={d.desa}>
									<td className="px-5 py-2.5 font-medium text-slate-800">{d.desa}</td>
									<td className="px-3 py-2.5 text-right text-slate-500">{d.rt}</td>
									<td className="px-3 py-2.5 text-right text-slate-600">{nf.format(d.total)}</td>
									<td className="px-3 py-2.5 text-right font-semibold text-rose-600">{nf.format(d.berisiko)}</td>
									<td className="px-3 py-2.5 text-right text-slate-500">{d.persenRisiko.toFixed(1)}%</td>
									<td className="px-3 py-2.5 text-right text-amber-700">{nf.format(d.belum)}</td>
									<td className="px-5 py-2.5 text-right text-slate-500">{d.persenBelum.toFixed(1)}%</td>
								</tr>
							))}
						</tbody>
						<tfoot>
							<tr className="border-t border-slate-200 bg-slate-50/60 font-semibold text-slate-800">
								<td className="px-5 py-2.5">Total</td>
								<td className="px-3 py-2.5 text-right">{nf.format(rekap.reduce((s, d) => s + d.rt, 0))}</td>
								<td className="px-3 py-2.5 text-right">{nf.format(total.total)}</td>
								<td className="px-3 py-2.5 text-right text-rose-700">{nf.format(total.berisiko)}</td>
								<td className="px-3 py-2.5 text-right">{persen(total.berisiko, total.total)}</td>
								<td className="px-3 py-2.5 text-right text-amber-700">{nf.format(total.belum)}</td>
								<td className="px-5 py-2.5 text-right">{persen(total.belum, total.berisiko)}</td>
							</tr>
						</tfoot>
					</table>
				</div>
			</Card>

			<div className="mt-4 grid gap-4 xl:grid-cols-2">
				<Card>
					<SectionHeader
						title="Prevalensi faktor risiko"
						description="Jumlah dan proporsi keluarga yang memenuhi setiap variabel penapisan."
					/>
					<div className="table-scroll overflow-x-auto">
						<table className="w-full min-w-[460px] text-sm">
							<thead>
								<tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
									<th className="px-5 py-2 font-semibold">Faktor</th>
									<th className="px-3 py-2 text-right font-semibold">Keluarga</th>
									<th className="px-3 py-2 text-right font-semibold">%</th>
									<th className="w-[30%] px-5 py-2 font-semibold">Proporsi</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-slate-50">
								{faktor.map((f) => (
									<tr key={f.key}>
										<td className="px-5 py-2 text-xs text-slate-700">{f.label}</td>
										<td className="px-3 py-2 text-right text-xs text-slate-600">{nf.format(f.count)}</td>
										<td className="px-3 py-2 text-right text-xs text-slate-500">{f.persen.toFixed(1)}%</td>
										<td className="px-5 py-2">
											<Bar
												value={f.persen}
												tone="rose"
												height="h-1.5"
											/>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</Card>

				<Card>
					<SectionHeader
						title="Pendampingan yang diterima"
						description="Distribusi jenis pendampingan pada 326 keluarga berisiko."
					/>
					<div className="space-y-2.5 px-5 py-4">
						{distribusi.map((d) => (
							<div key={d.label}>
								<div className="mb-1 flex items-baseline justify-between gap-2">
									<p className="text-[11px] text-slate-600">{d.label}</p>
									<p className="text-[11px] text-slate-500">
										{nf.format(d.count)} ({persen(d.count, risiko.length)})
									</p>
								</div>
								<Bar
									value={d.count}
									max={risiko.length}
									tone={d.label === "Tidak ada" ? "amber" : "emerald"}
									height="h-1.5"
								/>
							</div>
						))}
					</div>
				</Card>
			</div>

			<Card className="mt-4 overflow-hidden">
				<SectionHeader
					title="Rekomendasi program per desa"
					description="Berdasarkan faktor risiko dominan pada keluarga berisiko di masing-masing desa."
				/>
				<div className="table-scroll overflow-x-auto">
					<table className="w-full min-w-[700px] text-sm">
						<thead>
							<tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
								<th className="px-5 py-2.5 font-semibold">Desa</th>
								<th className="px-3 py-2.5 font-semibold">Faktor dominan</th>
								<th className="px-3 py-2.5 text-right font-semibold">Keluarga</th>
								<th className="px-5 py-2.5 font-semibold">Rekomendasi program</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-slate-50">
							{program.map((p) => (
								<tr key={p.desa}>
									<td className="px-5 py-2.5 font-medium text-slate-800">{p.desa}</td>
									<td className="px-3 py-2.5 text-xs text-slate-600">{p.faktor}</td>
									<td className="px-3 py-2.5 text-right text-xs text-slate-600">{p.jumlah}</td>
									<td className="px-5 py-2.5 text-xs text-slate-600">{p.program}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</Card>

			<div className="mt-4 grid gap-4 xl:grid-cols-3">
				<Card className="xl:col-span-2 overflow-hidden">
					<SectionHeader
						title="Wilayah dengan risiko tertinggi"
						description="15 RT/dusun dengan jumlah keluarga berisiko terbanyak."
					/>
					<div className="table-scroll overflow-x-auto">
						<table className="w-full min-w-[520px] text-sm">
							<thead>
								<tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
									<th className="px-5 py-2 font-semibold">Desa / RT / Dusun</th>
									<th className="px-3 py-2 text-right font-semibold">Keluarga</th>
									<th className="px-3 py-2 text-right font-semibold">Berisiko</th>
									<th className="px-5 py-2 text-right font-semibold">%</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-slate-50">
								{rts.slice(0, 15).map((r, i) => (
									<tr key={`${r.desa}-${r.rt}-${r.dusun}-${i}`}>
										<td className="px-5 py-2 text-xs text-slate-700">
											{r.desa}
											<span className="block text-[10px] text-slate-400">
												{r.rt} · {r.dusun}
											</span>
										</td>
										<td className="px-3 py-2 text-right text-xs text-slate-600">{r.total}</td>
										<td className="px-3 py-2 text-right text-xs font-semibold text-rose-600">{r.berisiko}</td>
										<td className="px-5 py-2 text-right text-xs text-slate-500">{persen(r.berisiko, r.total)}</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</Card>

				<Card>
					<SectionHeader
						title="Catatan model & data"
						description="Ringkasan kualitas model dan temuan validasi."
					/>
					<div className="space-y-3 px-5 py-4 text-xs text-slate-600">
						<div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
							<span>Akurasi C4.5</span>
							<Badge tone="emerald">{(model.metricsC45.accuracy * 100).toFixed(2)}%</Badge>
						</div>
						<div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
							<span>Recall C4.5</span>
							<Badge tone="sky">{(model.metricsC45.recall * 100).toFixed(2)}%</Badge>
						</div>
						<div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
							<span>Akurasi Naive Bayes</span>
							<Badge tone="slate">{(model.metricsNB.accuracy * 100).toFixed(2)}%</Badge>
						</div>
						<div className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-amber-800">
							<span>Label perlu verifikasi</span>
							<Badge tone="amber">{anomali.length} keluarga</Badge>
						</div>
						<div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2">
							<span>Catatan pendampingan baru</span>
							<Badge tone="emerald">{logs.length}</Badge>
						</div>
						<p className="text-[11px] leading-relaxed text-slate-400">
							Model dilatih ulang pada seluruh data mitra. Hasil evaluasi menggunakan stratified 5-fold cross-validation
							dengan seed tetap.
						</p>
					</div>
				</Card>
			</div>

			<div className="mt-8 grid gap-8 text-xs text-slate-600 sm:grid-cols-2">
				<div>
					<p>Mengetahui,</p>
					<p className="mt-1 font-medium text-slate-700">Dinas Pengendalian Penduduk dan Keluarga Berencana</p>
					<div className="mt-16 border-t border-slate-300 pt-1 text-[11px] text-slate-400">Nama &amp; tanda tangan</div>
				</div>
				<div>
					<p>Tutuyan, {new Date().getFullYear()}</p>
					<p className="mt-1 font-medium text-slate-700">Petugas Pendamping (PKB/PLKB)</p>
					<div className="mt-16 border-t border-slate-300 pt-1 text-[11px] text-slate-400">Nama &amp; tanda tangan</div>
				</div>
			</div>

			<p className="mt-6 text-[10px] leading-relaxed text-slate-400">
				Sumber data: Rekapitulasi Keluarga Berisiko Stunting, Verifikasi dan Validasi Keluarga Berisiko Stunting,
				Semester 1 Tahun 2025. Data bersifat rahasia; nama keluarga pada laporan ini disamarkan.
			</p>
		</div>
	)
}
