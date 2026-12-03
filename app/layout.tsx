import type { Metadata } from "next"
import "./globals.css"
import { MobileNav, SidebarNav } from "@/components/nav"
import { IconShield } from "@/components/icons"

export const metadata: Metadata = {
	title: "SIPENTING — Prioritas Pendampingan Stunting",
	description:
		"Sistem pendukung keputusan prioritas pendampingan keluarga berisiko stunting dengan metode SAW dan C4.5."
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
	return (
		<html
			lang="id"
			suppressHydrationWarning>
			<body className="bg-slate-50 text-slate-800 antialiased">
				<div className="min-h-screen lg:flex">
					<aside className="hidden w-64 shrink-0 flex-col bg-slate-900 px-4 py-5 lg:sticky lg:top-0 lg:flex lg:h-screen print:hidden">
						<div className="flex items-center gap-3 px-2">
							<div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 text-lg font-black text-slate-900 shadow-lg shadow-emerald-900/30">
								S
							</div>
							<div>
								<p className="text-sm font-bold tracking-wide text-white">SIPENTING</p>
								<p className="text-[10px] font-medium uppercase tracking-[0.12em] text-slate-400">Prioritas Stunting</p>
							</div>
						</div>

						<p className="mt-7 px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">Menu</p>
						<div className="mt-2">
							<SidebarNav />
						</div>

						<div className="mt-auto rounded-xl border border-white/5 bg-white/5 p-3">
							<div className="flex items-center gap-2 text-emerald-400">
								<IconShield className="h-4 w-4" />
								<p className="text-[11px] font-semibold text-slate-200">Kerahasiaan data</p>
							</div>
							<p className="mt-1.5 text-[10px] leading-relaxed text-slate-400">
								Nama disamarkan secara default. Mode verifikasi menampilkan identitas lengkap.
							</p>
						</div>

						<div className="mt-4 px-2 pb-1">
							<p className="text-[10px] uppercase tracking-wider text-slate-500">Mitra</p>
							<p className="mt-0.5 text-[11px] font-medium leading-snug text-slate-300">
								Dinas Pengendalian Penduduk dan Keluarga Berencana
							</p>
							<p className="mt-1 text-[10px] text-slate-500">Semester 1 · 2025</p>
						</div>
					</aside>

					<div className="min-w-0 flex-1">
						<header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur print:hidden">
							<div className="flex items-center justify-between gap-4 px-4 py-3 lg:px-8">
								<div className="min-w-0">
									<p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400">
										Sistem Pendukung Keputusan
									</p>
									<p className="truncate text-sm font-semibold text-slate-800">
										Prioritas Pendampingan Keluarga Berisiko Stunting
									</p>
								</div>
								<div className="hidden items-center gap-2 sm:flex">
									<span className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-[11px] font-medium text-slate-600">
										SAW + C4.5
									</span>
									<span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-medium text-emerald-700">
										949 keluarga · 4 desa
									</span>
								</div>
							</div>
							<MobileNav />
						</header>

						<main className="mx-auto w-full max-w-[1440px] px-4 py-6 lg:px-8 lg:py-8 print:max-w-none print:p-0">
							{children}
						</main>

						<footer className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 pb-8 text-[11px] text-slate-400 lg:px-8 print:hidden">
							<p>SIPENTING · Prototipe akademik · Data mitra bersifat rahasia.</p>
							<p>Dinas P2KB · Semester 1 2025</p>
						</footer>
					</div>
				</div>
			</body>
		</html>
	)
}
