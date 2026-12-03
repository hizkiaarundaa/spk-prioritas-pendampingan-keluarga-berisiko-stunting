import { NextRequest } from "next/server"
import { getAllKeluarga } from "@/lib/db"
import { computeSaw, parseWeights } from "@/lib/saw"
import { faktorAktif, programUntukFaktor } from "@/lib/rule"
import { maskName } from "@/lib/format"
import { pendampinganLabel } from "@/lib/types"
import { toCsv } from "@/lib/csv"

export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
	const params = Object.fromEntries(request.nextUrl.searchParams.entries())
	const criteria = parseWeights(params)
	const real = params.real === "1"

	const rows = getAllKeluarga().filter((r) => r.kategori === "V")
	const saw = computeSaw(rows, criteria)

	const csv = toCsv(
		[
			"Peringkat",
			"Kelas Prioritas",
			"Skor SAW",
			"Kepala Keluarga",
			"Desa",
			"RT",
			"Dusun",
			"Jumlah Faktor",
			"Faktor Risiko",
			"Pendampingan Diterima",
			"Rekomendasi Program"
		],
		saw.items.map((item) => {
			const faktor = faktorAktif(item.keluarga)
			return [
				item.rank,
				item.tier,
				item.score.toFixed(4),
				real ? item.keluarga.kepala : maskName(item.keluarga.kepala),
				item.keluarga.desa,
				item.keluarga.rt,
				item.keluarga.dusun,
				item.values.faktor,
				faktor.map((f) => f.label).join("; "),
				pendampinganLabel(item.keluarga.pendampingan),
				programUntukFaktor(faktor[0]?.key ?? "jamban")
			]
		})
	)

	return new Response(csv, {
		headers: {
			"Content-Type": "text/csv; charset=utf-8",
			"Content-Disposition": 'attachment; filename="prioritas-saw.csv"'
		}
	})
}
