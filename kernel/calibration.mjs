// calibration.mjs — 10-bucket calibration table + chart data.

/**
 * Partition predictions into 10 equal-width probability buckets [0-0.1), [0.1-0.2), ..., [0.9-1.0].
 * @param {{ predicted: number, outcome: 0|1 }[]} predictions
 * @returns {{ bucket: string, n: number, predicted_avg: number|null, actual_rate: number|null, diff: number|null }[]}
 */
export function tenBuckets(predictions) {
  const buckets = Array.from({ length: 10 }, (_, i) => ({
    bucket: `${i * 10}-${i * 10 + 10}`,
    n: 0,
    _sumPredicted: 0,
    _sumOutcome: 0,
  }));

  for (const { predicted, outcome } of predictions) {
    // Clamp 1.0 into the last bucket.
    const idx = Math.min(9, Math.floor(predicted * 10));
    buckets[idx].n            += 1;
    buckets[idx]._sumPredicted += predicted;
    buckets[idx]._sumOutcome   += outcome;
  }

  return buckets.map(b => {
    const predicted_avg = b.n > 0 ? b._sumPredicted / b.n : null;
    const actual_rate   = b.n > 0 ? b._sumOutcome   / b.n : null;
    const diff          = predicted_avg !== null && actual_rate !== null
      ? Math.abs(predicted_avg - actual_rate)
      : null;
    return {
      bucket:        b.bucket,
      n:             b.n,
      predicted_avg,
      actual_rate,
      diff,
    };
  });
}

/**
 * Root-mean-squared calibration error, weighted by bucket size.
 * @param {{ n: number, diff: number|null }[]} buckets
 * @returns {number|null}
 */
export function calibrationError(buckets) {
  const filled = buckets.filter(b => b.n > 0 && b.diff !== null);
  if (filled.length === 0) return null;
  const totalN = filled.reduce((s, b) => s + b.n, 0);
  const weightedSumSq = filled.reduce((s, b) => s + b.n * b.diff ** 2, 0);
  return Math.sqrt(weightedSumSq / totalN);
}

/**
 * Chart-ready data: x = predicted_avg per bucket, y = actual_rate per bucket.
 * Null-bucket entries are omitted from x/y/n.
 * diagonal is the perfect-calibration reference line.
 * @param {{ bucket: string, n: number, predicted_avg: number|null, actual_rate: number|null }[]} buckets
 */
export function chartData(buckets) {
  const filled = buckets.filter(b => b.n > 0);
  return {
    x:        filled.map(b => b.predicted_avg),
    y:        filled.map(b => b.actual_rate),
    n:        filled.map(b => b.n),
    diagonal: [{ x: 0, y: 0 }, { x: 1, y: 1 }],
  };
}
