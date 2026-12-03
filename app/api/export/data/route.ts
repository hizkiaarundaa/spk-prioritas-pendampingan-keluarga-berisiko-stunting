import { NextRequest } from "next/server";
import { getAllKeluarga } from "@/lib/db";
import { getModelBundle, toDataRow } from "@/lib/model";
import { predictTree } from "@/lib/c45";
import { maskKKI, maskName } from "@/lib/format";
import { pendampinganLabel, peringkatLabel } from "@/lib/types";
import { toCsv } from "@/lib/csv";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const real = request.nextUrl.searchParams.get("real") === "1";
  const rows = getAllKeluarga();
  const model = getModelBundle();

  const csv = toCsv(
    [
      "No",
      "Desa",
      "RT",
      "Dusun",
      "KKI",
      "Kepala Keluarga",
      "Istri",
      "Baduta 0-23",
      "Balita 24-59",
      "PUS Hamil",
      "Air Tidak Layak",
      "Jamban Tidak Layak",
      "Terlalu Muda",
      "Terlalu Tua",
      "Terlalu Dekat",
      "Terlalu Banyak",
      "Bukan KB Modern",
      "Kategori",
      "Prediksi C4.5",
      "Peringkat Kesejahteraan",
      "Pendampingan",
    ],
    rows.map((r) => [
      r.no,
      r.desa,
      r.rt,
      r.dusun,
      real ? r.kki : maskKKI(r.kki),
      real ? r.kepala : maskName(r.kepala),
      real ? r.istri : maskName(r.istri || "-"),
      r.anak023,
      r.anak2459,
      r.pusHamil,
      r.air,
      r.jamban,
      r.muda,
      r.tua,
      r.dekat,
      r.banyak,
      r.bukanKb,
      r.kategori,
      predictTree(model.tree, toDataRow(r)).label,
      peringkatLabel(r.peringkat),
      pendampinganLabel(r.pendampingan),
    ])
  );

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="data-keluarga-krs.csv"',
    },
  });
}
