/**
 * Naive Bayes Bernoulli untuk fitur biner (V / bukan V).
 * Dipakai sebagai pembanding C4.5 pada laporan evaluasi.
 */

import {
  type Confusion,
  type DataRow,
  type Metrics,
  metricsFromConfusion,
  stratifiedFolds,
} from "./c45";

export type NBModel = {
  labels: string[];
  logPriors: Record<string, number>;
  likelihood: Record<string, Record<string, { p1: number; p0: number }>>;
  counts: Record<string, number>;
};

function isPositive(value: string | undefined): boolean {
  return value === "V";
}

export function trainNaiveBayes(
  rows: DataRow[],
  features: readonly string[],
  target: string
): NBModel {
  const byClass = new Map<string, DataRow[]>();
  for (const row of rows) {
    const label = row[target];
    const arr = byClass.get(label);
    if (arr) arr.push(row);
    else byClass.set(label, [row]);
  }

  const labels = [...byClass.keys()].sort();
  const logPriors: Record<string, number> = {};
  const counts: Record<string, number> = {};
  const likelihood: Record<
    string,
    Record<string, { p1: number; p0: number }>
  > = {};

  for (const label of labels) {
    const classRows = byClass.get(label) ?? [];
    counts[label] = classRows.length;
    logPriors[label] = Math.log(classRows.length / rows.length);
    likelihood[label] = {};

    for (const feature of features) {
      let positive = 0;
      for (const row of classRows) {
        if (isPositive(row[feature])) positive++;
      }
      // Laplace smoothing untuk distribusi Bernoulli
      const p1 = (positive + 1) / (classRows.length + 2);
      likelihood[label][feature] = { p1, p0: 1 - p1 };
    }
  }

  return { labels, logPriors, likelihood, counts };
}

export function predictNaiveBayes(
  model: NBModel,
  row: DataRow,
  positiveLabel = "V"
): { label: string; probability: number; scores: Record<string, number> } {
  const scores: Record<string, number> = {};
  for (const label of model.labels) {
    let score = model.logPriors[label];
    for (const [feature, { p1, p0 }] of Object.entries(
      model.likelihood[label]
    )) {
      score += Math.log(isPositive(row[feature]) ? p1 : p0);
    }
    scores[label] = score;
  }

  const maxScore = Math.max(...Object.values(scores));
  const expScores: Record<string, number> = {};
  let total = 0;
  for (const [label, score] of Object.entries(scores)) {
    const e = Math.exp(score - maxScore);
    expScores[label] = e;
    total += e;
  }
  for (const label of model.labels) expScores[label] /= total;

  let bestLabel = model.labels[0];
  for (const label of model.labels) {
    if (expScores[label] > expScores[bestLabel]) bestLabel = label;
  }

  return {
    label: bestLabel,
    probability: expScores[positiveLabel] ?? 0,
    scores: expScores,
  };
}

export function crossValidateNaiveBayes(
  rows: DataRow[],
  features: readonly string[],
  target: string,
  k = 5,
  seed = 42
): Metrics {
  const folds = stratifiedFolds(rows, target, k, seed);
  const confusion: Confusion = { tp: 0, fp: 0, fn: 0, tn: 0 };
  const accuracies: number[] = [];

  for (let i = 0; i < folds.length; i++) {
    const test = folds[i];
    const train = folds.filter((_, j) => j !== i).flat();
    const model = trainNaiveBayes(train, features, target);

    let correct = 0;
    for (const row of test) {
      const actual = row[target];
      const predicted = predictNaiveBayes(model, row).label;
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
