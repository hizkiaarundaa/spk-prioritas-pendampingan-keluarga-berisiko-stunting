import Link from "next/link"
import { getKeluargaSudahDidampingi, getAllKeluarga, getPendampingan } from "@/lib/db"
import { computeSaw } from "@/lib/saw"
import { prevalensiFaktor, rekapPerDesa } from "@/lib/analytics"
import { maskName, nf, persen, tanggalIndo } from "@/lib/format"
import { belumDidampingi, pendampinganLabel } from "@/lib/types"
import { aturanBkkbn } from "@/lib/rule"
import { getModelBundle } from "@/lib/model"
import { Badge, Bar, Card, FactorChips, PageHeader, PrioritasBadge, SectionHeader, StatCard } from "@/components/ui"
import { IconArrowRight, IconClipboard, IconData, IconRank, IconShield, IconTree } from "@/components/icons"

export const dynamic = "force-dynamic"

export default function DashboardPage() {
	const rows = getAllKeluarga()
	const logs = getPendampingan()
	const logSet = getKeluargaSudahDidampingi()
	const model = getModelBundle()

	const risiko = rows.filter((r) => r.kategori === "V")
	const belum = risiko.filter((r) => belumDidampingi(r.pendampingan) && !logSet.has(r.id))
	const rekap = rekapPerDesa(rows, logSet)
	const faktor = prevalensiFaktor(rows)
	const saw = computeSaw(risiko)
	const top = saw.items.slice(0, 10)
	const anomali = rows.filter((k) => (k.kategori === "V") !== aturanBkkbn(k))

	const langkah = [
		{ icon: IconData, title: "Data KRS", desc: "949 keluarga · 4 desa" },
		{ icon: IconTree, title: "C4.5", desc: "Skrining risiko" },
		{ icon: IconRank, title: "SAW", desc: "Perangkingan prioritas" },
		{ icon: IconClipboard, title: "Tindak lanjut", desc: "Daftar kerja petugas" }
	]

	return (
		<div>
			<PageHeader
				eyebrow="Ringkasan"
				title="Dashboard Prioritas Pendampingan"
				description="Data Rekapitulasi Keluarga Berisiko Stunting Semester 1 Tahun 2025, Kabupaten Bolaang Mongondow Timur.">
				<Link
					href="/prioritas"
					className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700">
					Lihat daftar prioritas
					<IconArrowRight className="h-3.5 w-3.5" />
				</Link>
				<Link
					href="/klasifikasi"
					className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50">
					Evaluasi model
				</Link>
			</PageHeader>

			<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
				<StatCard
					label="Total keluarga"
					value={nf.format(rows.length)}
					note={`${rekap.length} desa · ${rekap.reduce((s, d) => s + d.rt, 0)} RT`}
					tone="sky"
					icon={<IconData className="h-5 w-5" />}
				/>
				<StatCard
					label="Keluarga berisiko"
					value={nf.format(risiko.length)}
					unit={`(${persen(risiko.length, rows.length)})`}
					note="Kategori V hasil penapisan BKKBN"
					tone="rose"
					icon={<IconTree className="h-5 w-5" />}
				/>
				<StatCard
					label="Belum didampingi"
					value={nf.format(belum.length)}
					note={`${persen(belum.length, risiko.length)} dari keluarga berisiko`}
					tone="amber"
					icon={<IconClipboard className="h-5 w-5" />}
				/>
				<StatCard
					label="Prioritas tinggi"
					value={nf.format(saw.tiers.Tinggi)}
					note="20% teratas hasil SAW"
					tone="emerald"
					icon={<IconRank className="h-5 w-5" />}
				/>
			</div>

			<Card className="mt-4 p-4">
				<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
					{langkah.map(({ icon: Icon, title, desc }, i) => (
						<div
							key={title}
							className="flex items-center gap-3">
							<div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
								<Icon className="h-4 w-4" />
							</div>
							<div className="min-w-0">
								<p className="text-xs font-semibold text-slate-800">
									{i + 1}. {title}
								</p>
								<p className="truncate text-[11px] text-slate-500">{desc}</p>
							</div>
						</div>
					))}
				</div>
			</Card>

			<div className="mt-4 grid gap-4 xl:grid-cols-3">
				<Card className="xl:col-span-2">
					<SectionHeader
						title="Sebaran risiko per desa"
						description="Jumlah keluarga sasaran dan keluarga kategori berisiko."
						action={
							<Link
								href="/laporan"
								className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800">
								Laporan lengkap
							</Link>
						}
					/>
					<div className="table-scroll overflow-x-auto">
						<table className="w-full min-w-[620px] text-sm">
							<thead>
								<tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
									<th className="px-5 py-2.5 font-semibold">Desa</th>
									<th className="px-3 py-2.5 text-right font-semibold">Keluarga</th>
									<th className="px-3 py-2.5 text-right font-semibold">Berisiko</th>
									<th className="px-3 py-2.5 text-right font-semibold">Belum didampingi</th>
									<th className="w-[28%] px-5 py-2.5 font-semibold">Proporsi risiko</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-slate-50">
								{rekap.map((d) => (
									<tr
										key={d.desa}
										className="hover:bg-slate-50/60">
										<td className="px-5 py-3 font-medium text-slate-800">
											{d.desa}
											<span className="ml-1.5 text-[11px] font-normal text-slate-400">{d.rt} RT</span>
										</td>
										<td className="px-3 py-3 text-right text-slate-600">{nf.format(d.total)}</td>
										<td className="px-3 py-3 text-right font-semibold text-rose-600">{nf.format(d.berisiko)}</td>
										<td className="px-3 py-3 text-right text-amber-700">{nf.format(d.belum)}</td>
										<td className="px-5 py-3">
											<div className="flex items-center gap-2">
												<Bar
													value={d.persenRisiko}
													tone="rose"
												/>
												<span className="w-11 text-right text-[11px] text-slate-500">{d.persenRisiko.toFixed(0)}%</span>
											</div>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</Card>

				<Card>
					<SectionHeader
						title="Faktor risiko dominan"
						description="Prevalensi variabel penapisan pada seluruh keluarga."
					/>
					<div className="space-y-3.5 px-5 py-4">
						{faktor.map((f) => (
							<div key={f.key}>
								<div className="mb-1 flex items-baseline justify-between gap-2">
									<p className="text-xs font-medium text-slate-700">{f.label}</p>
									<p className="text-[11px] text-slate-500">
										{nf.format(f.count)} <span className="text-slate-400">({f.persen.toFixed(1)}%)</span>
									</p>
								</div>
								<Bar
									value={f.persen}
									tone="rose"
									height="h-1.5"
								/>
							</div>
						))}
					</div>
				</Card>
			</div>

			<div className="mt-4 grid gap-4 xl:grid-cols-3">
				<Card className="xl:col-span-2">
					<SectionHeader
						title="10 prioritas pendampingan teratas"
						description="Hasil SAW pada 326 keluarga berisiko dengan bobot default."
						action={
							<Link
								href="/prioritas"
								className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800">
								Semua peringkat
								<IconArrowRight className="h-3 w-3" />
							</Link>
						}
					/>
					<div className="table-scroll overflow-x-auto">
						<table className="w-full min-w-[680px] text-sm">
							<thead>
								<tr className="border-b border-slate-100 text-left text-[11px] uppercase tracking-wide text-slate-400">
									<th className="w-10 px-5 py-2.5 font-semibold">#</th>
									<th className="px-3 py-2.5 font-semibold">Kepala keluarga</th>
									<th className="px-3 py-2.5 font-semibold">Wilayah</th>
									<th className="px-3 py-2.5 font-semibold">Faktor</th>
									<th className="px-3 py-2.5 text-right font-semibold">Skor</th>
									<th className="px-5 py-2.5 font-semibold">Kelas</th>
								</tr>
							</thead>
							<tbody className="divide-y divide-slate-50">
								{top.map((item, i) => (
									<tr
										key={item.keluarga.id}
										className="hover:bg-slate-50/60">
										<td className="px-5 py-2.5 text-xs font-bold text-slate-400">{i + 1}</td>
										<td className="px-3 py-2.5">
											<p className="text-xs font-semibold text-slate-800">{maskName(item.keluarga.kepala)}</p>
											<p className="text-[10px] text-slate-400">
												Peringkat {item.keluarga.peringkat === "0" ? "belum teridentifikasi" : item.keluarga.peringkat}
											</p>
										</td>
										<td className="px-3 py-2.5 text-xs text-slate-500">
											{item.keluarga.desa}
											<span className="block text-[10px] text-slate-400">
												{item.keluarga.rt} · {item.keluarga.dusun}
											</span>
										</td>
										<td className="px-3 py-2.5">
											<FactorChips
												keluarga={item.keluarga}
												max={3}
											/>
										</td>
										<td className="px-3 py-2.5 text-right text-xs font-semibold text-slate-700">
											{item.score.toFixed(3)}
										</td>
										<td className="px-5 py-2.5">
											<PrioritasBadge tier={item.tier} />
										</td>
									</tr>
								))}
							</tbody>
						</table>
					</div>
				</Card>

				<div className="space-y-4">
					<Card>
						<SectionHeader
							title="Kesiapan data & model"
							description="Validasi silang 5-fold pada data mitra."
						/>
						<div className="space-y-3 px-5 py-4">
							<div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
								<div>
									<p className="text-[11px] text-slate-500">Akurasi C4.5</p>
									<p className="text-lg font-bold text-emerald-700">{persen(model.metricsC45.accuracy, 1, 2)}</p>
								</div>
								<Badge tone="emerald">Terbaik</Badge>
							</div>
							<div className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
								<div>
									<p className="text-[11px] text-slate-500">Akurasi Naive Bayes</p>
									<p className="text-lg font-bold text-slate-700">{persen(model.metricsNB.accuracy, 1, 2)}</p>
								</div>
								<Badge tone="slate">Pembanding</Badge>
							</div>
							<div className="flex items-start gap-2 rounded-xl border border-amber-100 bg-amber-50/70 px-3 py-2.5">
								<IconShield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
								<p className="text-[11px] leading-relaxed text-amber-800">
									{anomali.length} keluarga memiliki label yang tidak sesuai aturan penapisan standar dan perlu
									diverifikasi petugas.
								</p>
							</div>
							<Link
								href="/data"
								className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
								Buka data keluarga
								<IconArrowRight className="h-3.5 w-3.5 text-slate-400" />
							</Link>
						</div>
					</Card>

					<Card>
						<SectionHeader
							title="Pendampingan terbaru"
							description="Catatan tindak lanjut yang diinput melalui aplikasi."
						/>
						{logs.length === 0 ? (
							<p className="px-5 py-6 text-xs leading-relaxed text-slate-500">
								Belum ada catatan pendampingan baru. Buka menu{" "}
								<Link
									href="/pendampingan"
									className="font-semibold text-emerald-700">
									Pendampingan
								</Link>{" "}
								untuk mencatat tindak lanjut.
							</p>
						) : (
							<ul className="divide-y divide-slate-50">
								{logs.slice(0, 4).map((log) => (
									<li
										key={log.id}
										className="px-5 py-3">
										<div className="flex items-start justify-between gap-2">
											<p className="text-xs font-semibold text-slate-800">{maskName(log.kepala ?? "-")}</p>
											<span className="shrink-0 text-[10px] text-slate-400">{tanggalIndo(log.tanggal)}</span>
										</div>
										<p className="mt-0.5 text-[11px] text-slate-500">
											{pendampinganLabel(log.jenis)} · {log.petugas}
										</p>
									</li>
								))}
							</ul>
						)}
					</Card>
				</div>
			</div>
		</div>
	)
}
