import { getAllKeluarga } from "./db"
import { buildTree, crossValidateC45, treeToRules, type DataRow, type Metrics, type Rule, type TreeNode } from "./c45"
import { crossValidateNaiveBayes, trainNaiveBayes, type NBModel } from "./naivebayes"
import { FITUR_MODEL, type Keluarga } from "./types"
import { aturanBkkbn } from "./rule"

export const FITUR_KEYS = FITUR_MODEL.map((f) => f.key)

export const FITUR_LABEL: Record<string, string> = Object.fromEntries(FITUR_MODEL.map((f) => [f.key, f.label]))

export function featureLabel(key: string): string {
	return FITUR_LABEL[key] ?? key
}

export function toDataRow(k: Keluarga): DataRow {
	const row: DataRow = { kategori: k.kategori }
	for (const f of FITUR_MODEL) {
		row[f.key] = String(k[f.key as keyof Keluarga] ?? "")
	}
	return row
}

export type FeatureImportance = {
	key: string
	label: string
	score: number
	splits: number
}

function hitungImportance(tree: TreeNode): FeatureImportance[] {
	const map = new Map<string, { score: number; splits: number }>()

	function walk(node: TreeNode) {
		if (node.kind === "leaf") return
		const current = map.get(node.feature) ?? { score: 0, splits: 0 }
		current.score += node.n * node.gainRatio
		current.splits += 1
		map.set(node.feature, current)
		for (const branch of node.branches) walk(branch.node)
	}

	walk(tree)

	const total = [...map.values()].reduce((s, v) => s + v.score, 0)
	return [...map.entries()]
		.map(([key, v]) => ({
			key,
			label: featureLabel(key),
			score: total ? v.score / total : 0,
			splits: v.splits
		}))
		.sort((a, b) => b.score - a.score)
}

export type ModelBundle = {
	tree: TreeNode
	rules: Rule[]
	nb: NBModel
	metricsC45: Metrics
	metricsNB: Metrics
	importance: FeatureImportance[]
	jumlahKeluarga: number
	anomali: Keluarga[]
	rulesUtama: Rule[]
}

let cached: ModelBundle | null = null

export function getModelBundle(): ModelBundle {
	if (cached) return cached

	const keluarga = getAllKeluarga()
	const rows = keluarga.map(toDataRow)
	const options = { maxDepth: 5, minSamples: 5 }

	const tree = buildTree(rows, FITUR_KEYS, "kategori", options)
	const metricsC45 = crossValidateC45(rows, FITUR_KEYS, "kategori", options, 5, 42)
	const metricsNB = crossValidateNaiveBayes(rows, FITUR_KEYS, "kategori", 5, 42)
	const nb = trainNaiveBayes(rows, FITUR_KEYS, "kategori")
	const rules = treeToRules(tree)
	const anomali = keluarga.filter((k) => (k.kategori === "V") !== aturanBkkbn(k))

	cached = {
		tree,
		rules,
		nb,
		metricsC45,
		metricsNB,
		importance: hitungImportance(tree),
		jumlahKeluarga: keluarga.length,
		anomali,
		rulesUtama: rules.filter((r) => r.label === "V").slice(0, 8)
	}

	return cached
}
