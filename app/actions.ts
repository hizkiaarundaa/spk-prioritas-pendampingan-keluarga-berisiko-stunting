"use server";

import { revalidatePath } from "next/cache";
import { addPendampingan, getKeluargaById } from "@/lib/db";
import { getModelBundle } from "@/lib/model";
import { predictTree, type DataRow } from "@/lib/c45";
import { predictNaiveBayes } from "@/lib/naivebayes";
import { FITUR_MODEL, pendampinganLabel } from "@/lib/types";
import { maskName } from "@/lib/format";

export type PrediksiState = {
  status: "idle" | "ok" | "error";
  message?: string;
  c45?: string;
  c45Confidence?: number;
  nb?: string;
  nbProbability?: number;
  path?: { feature: string; value: string }[];
  faktorAktif?: string[];
};

export async function prediksiAction(
  _prev: PrediksiState,
  formData: FormData
): Promise<PrediksiState> {
  const row: DataRow = {};
  for (const fitur of FITUR_MODEL) {
    row[fitur.key] = formData.get(fitur.key) === "on" ? "V" : "X";
  }

  const model = getModelBundle();
  const c45 = predictTree(model.tree, row);
  const nb = predictNaiveBayes(model.nb, row);

  return {
    status: "ok",
    c45: c45.label,
    c45Confidence: c45.confidence,
    nb: nb.label,
    nbProbability: nb.probability,
    path: c45.path.map((p) => ({ feature: p.feature, value: p.value })),
    faktorAktif: FITUR_MODEL.filter((f) => row[f.key] === "V").map(
      (f) => f.label
    ),
  };
}

export type PendampinganState = {
  status: "idle" | "ok" | "error";
  message?: string;
};

export async function simpanPendampingan(
  _prev: PendampinganState,
  formData: FormData
): Promise<PendampinganState> {
  const keluargaId = Number(formData.get("keluargaId"));
  const tanggal = String(formData.get("tanggal") ?? "");
  const jenis = String(formData.get("jenis") ?? "");
  const petugas = String(formData.get("petugas") ?? "").trim();
  const catatan = String(formData.get("catatan") ?? "").trim();

  const keluarga = getKeluargaById(keluargaId);
  if (!keluarga) {
    return { status: "error", message: "Keluarga tidak ditemukan." };
  }
  if (!tanggal) {
    return { status: "error", message: "Tanggal pendampingan wajib diisi." };
  }
  if (!jenis) {
    return { status: "error", message: "Jenis pendampingan wajib dipilih." };
  }
  if (!petugas) {
    return { status: "error", message: "Nama petugas wajib diisi." };
  }

  addPendampingan({ keluargaId, tanggal, jenis, petugas, catatan });

  revalidatePath("/pendampingan");
  revalidatePath("/");
  revalidatePath("/laporan");

  return {
    status: "ok",
    message: `Pendampingan untuk keluarga ${maskName(keluarga.kepala)} berhasil dicatat (${pendampinganLabel(jenis)}).`,
  };
}
