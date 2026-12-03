/**
 * Implementasi algoritma C4.5 (Quinlan) untuk atribut diskret.
 * - Split multi-way berdasarkan nilai atribut.
 * - Kriteria pemilihan: information gain ratio.
 * - Berhenti jika node murni, kedalaman maksimum, sampel minimum,
 *   atau tidak ada gain positif.
 */

export type DataRow = Record<string, string>;

export type TreeNode =
  | {
      kind: "leaf";
      label: string;
      n: number;
      counts: Record<string, number>;
    }
  | {
      kind: "split";
      feature: string;
      n: number;
      counts: Record<string, number>;
      gain: number;
      gainRatio: number;
      splitInfo: number;
      branches: { value: string; node: TreeNode }[];
    };

export type C45Options = {
  maxDepth?: number;
  minSamples?: number;
};

export type PredictionPath = {
  feature: string;
  value: string;
  gainRatio: number;
};

export type TreePrediction = {
  label: string;
  confidence: number;
  path: PredictionPath[];
  leafCounts: Record<string, number>;
};

export type Confusion = { tp: number; fp: number; fn: number; tn: number };

export type Metrics = {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  macroF1: number;
  confusion: Confusion;
  n: number;
  folds?: number[];
};

export type Rule = {
  conditions: { feature: string; value: string }[];
  label: string;
  support: number;
  confidence: number;
};

function countLabels(rows: DataRow[], target: string): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const row of rows) {
    const value = row[target];
    counts[value] = (counts[value] ?? 0) + 1;
  }
  return counts;
}

function entropy(counts: Record<string, number>, n: number): number {
  if (n <= 0) return 0;
  let e = 0;
  for (const c of Object.values(counts)) {
    if (!c) continue;
    const p = c / n;
    e -= p * Math.log2(p);
  }
  return e;
}

function majority(counts: Record<string, number>): string {
  let best = "";
  let bestCount = -1;
  for (const [label, count] of Object.entries(counts)) {
    if (count > bestCount) {
      best = label;
      bestCount = count;
    }
  }
  return best;
}

function leaf(rows: DataRow[], target: string): TreeNode {
  const counts = countLabels(rows, target);
  return {
    kind: "leaf",
    label: majority(counts),
    n: rows.length,
    counts,
  };
}

type SplitCandidate = {
  feature: string;
  gain: number;
  gainRatio: number;
  splitInfo: number;
  groups: Map<string, DataRow[]>;
};

function bestSplit(
  rows: DataRow[],
  features: readonly string[],
  target: string
): SplitCandidate | null {
  const n = rows.length;
  const parentEntropy = entropy(countLabels(rows, target), n);
  let best: SplitCandidate | null = null;

  for (const feature of features) {
    const groups = new Map<string, DataRow[]>();
    for (const row of rows) {
      const value = String(row[feature] ?? "");
      const group = groups.get(value);
      if (group) group.push(row);
      else groups.set(value, [row]);
    }
    if (groups.size < 2) continue;

    let weightedEntropy = 0;
    let splitInfo = 0;
    for (const group of groups.values()) {
      const p = group.length / n;
      weightedEntropy += p * entropy(countLabels(group, target), group.length);
      splitInfo -= p * Math.log2(p);
    }

    const gain = parentEntropy - weightedEntropy;
    if (gain <= 1e-9 || splitInfo <= 1e-12) continue;
    const gainRatio = gain / splitInfo;

    if (
      !best ||
      gainRatio > best.gainRatio + 1e-12 ||
      (Math.abs(gainRatio - best.gainRatio) <= 1e-12 && gain > best.gain)
    ) {
      best = { feature, gain, gainRatio, splitInfo, groups };
    }
  }

  return best;
}

export function buildTree(
  rows: DataRow[],
  features: readonly string[],
  target: string,
  options: C45Options = {},
  depth = 0
): TreeNode {
  const maxDepth = options.maxDepth ?? 6;
  const minSamples = options.minSamples ?? 5;
  const counts = countLabels(rows, target);

  if (rows.length === 0) {
    return { kind: "leaf", label: "X", n: 0, counts: { X: 0 } };
  }

  const isPure = Object.keys(counts).length <= 1;
  if (
    isPure ||
    depth >= maxDepth ||
    rows.length < minSamples ||
    features.length === 0
  ) {
    return leaf(rows, target);
  }

  const split = bestSplit(rows, features, target);
  if (!split) return leaf(rows, target);

  const remaining = features.filter((f) => f !== split.feature);
  const branches = [...split.groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([value, subset]) => ({
      value,
      node: buildTree(subset, remaining, target, options, depth + 1),
    }));

  return {
    kind: "split",
    feature: split.feature,
    n: rows.length,
    counts,
    gain: split.gain,
    gainRatio: split.gainRatio,
    splitInfo: split.splitInfo,
    branches,
  };
}

export function predictTree(tree: TreeNode, row: DataRow): TreePrediction {
  let node = tree;
  const path: PredictionPath[] = [];

  while (node.kind === "split") {
    const value = String(row[node.feature] ?? "");
    const branch = node.branches.find((b) => b.value === value);
    if (!branch) {
      const label = majority(node.counts);
      return {
        label,
        confidence: (node.counts[label] ?? 0) / Math.max(node.n, 1),
        path,
        leafCounts: node.counts,
      };
    }
    path.push({
      feature: node.feature,
      value,
      gainRatio: node.gainRatio,
    });
    node = branch.node;
  }

  return {
    label: node.label,
    confidence: (node.counts[node.label] ?? 0) / Math.max(node.n, 1),
    path,
    leafCounts: node.counts,
  };
}

export function treeToRules(tree: TreeNode): Rule[] {
  const rules: Rule[] = [];

  function walk(
    node: TreeNode,
    conditions: { feature: string; value: string }[]
  ) {
    if (node.kind === "leaf") {
      rules.push({
        conditions,
        label: node.label,
        support: node.n,
        confidence:
          node.n > 0 ? (node.counts[node.label] ?? 0) / node.n : 0,
      });
      return;
    }
    for (const branch of node.branches) {
      walk(branch.node, [
        ...conditions,
        { feature: node.feature, value: branch.value },
      ]);
    }
  }

  walk(tree, []);
  return rules.sort((a, b) => b.support - a.support);
}

export function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function stratifiedFolds(
  rows: DataRow[],
  target: string,
  k: number,
  seed = 42
): DataRow[][] {
  const rng = createRng(seed);
  const byClass = new Map<string, DataRow[]>();
  for (const row of rows) {
    const label = row[target];
    const arr = byClass.get(label);
    if (arr) arr.push(row);
    else byClass.set(label, [row]);
  }

  const folds: DataRow[][] = Array.from({ length: k }, () => []);
  for (const classRows of byClass.values()) {
    shuffled(classRows, rng).forEach((row, i) => folds[i % k].push(row));
  }
  return folds;
}

export function metricsFromConfusion(
  confusion: Confusion,
  folds?: number[]
): Metrics {
  const { tp, fp, fn, tn } = confusion;
  const n = tp + fp + fn + tn;
  const accuracy = n ? (tp + tn) / n : 0;
  const precision = tp + fp ? tp / (tp + fp) : 0;
  const recall = tp + fn ? tp / (tp + fn) : 0;
  const f1 =
    precision + recall ? (2 * precision * recall) / (precision + recall) : 0;

  const precisionX = tn + fn ? tn / (tn + fn) : 0;
  const recallX = tn + fp ? tn / (tn + fp) : 0;
  const f1X =
    precisionX + recallX
      ? (2 * precisionX * recallX) / (precisionX + recallX)
      : 0;

  return {
    accuracy,
    precision,
    recall,
    f1,
    macroF1: (f1 + f1X) / 2,
    confusion,
    n,
    folds,
  };
}

export function crossValidateC45(
  rows: DataRow[],
  features: readonly string[],
  target: string,
  options: C45Options = {},
  k = 5,
  seed = 42
): Metrics {
  const folds = stratifiedFolds(rows, target, k, seed);
  const confusion: Confusion = { tp: 0, fp: 0, fn: 0, tn: 0 };
  const accuracies: number[] = [];

  for (let i = 0; i < folds.length; i++) {
    const test = folds[i];
    const train = folds.filter((_, j) => j !== i).flat();
    const tree = buildTree(train, features, target, options);

    let correct = 0;
    for (const row of test) {
      const actual = row[target];
      const predicted = predictTree(tree, row).label;
      if (actual === predicted) correct++;

      if (actual === "V" && predicted === "V") confusion.tp++;
      else if (actual === "X" && predicted === "V") confusion.fp++;
      else if (actual === "V" && predicted === "X") confusion.fn++;
      else confusion.tn++;
    }
    accuracies.push(test.length ? correct / test.length : 0);
  }

  return metricsFromConfusion(confusion, accuracies);
}
