// brier.mjs — Pure scoring math. Zero deps.
// Brier 1950: BS = (f - o)^2, averaged over N predictions.
// Log loss = cross-entropy: -(o*log(p) + (1-o)*log(1-p)).

/**
 * Single-prediction Brier score.
 * @param {number} predicted  - probability in [0,1]
 * @param {number} outcome    - 0 or 1
 * @returns {number}
 */
export function brierScore(predicted, outcome) {
  return (predicted - outcome) ** 2;
}

/**
 * Single-prediction log loss (binary cross-entropy).
 * Clamps p to [eps, 1-eps] to avoid log(0).
 * @param {number} predicted
 * @param {number} outcome    - 0 or 1
 * @param {number} [eps=1e-15]
 * @returns {number}
 */
export function logLoss(predicted, outcome, eps = 1e-15) {
  const p = Math.max(eps, Math.min(1 - eps, predicted));
  return -(outcome * Math.log(p) + (1 - outcome) * Math.log(1 - p));
}

/**
 * Aggregate stats over a set of resolved predictions.
 * @param {{ predicted: number, outcome: 0|1 }[]} predictions
 * @returns {{ n: number, brier: number, logLoss: number, accuracy: number }}
 */
export function aggregate(predictions) {
  if (!predictions || predictions.length === 0) {
    return { n: 0, brier: null, logLoss: null, accuracy: null };
  }
  let sumBrier = 0;
  let sumLL = 0;
  let correct = 0;
  for (const { predicted, outcome } of predictions) {
    sumBrier += brierScore(predicted, outcome);
    sumLL    += logLoss(predicted, outcome);
    correct  += Math.round(predicted) === outcome ? 1 : 0;
  }
  const n = predictions.length;
  return {
    n,
    brier:    sumBrier / n,
    logLoss:  sumLL / n,
    accuracy: correct / n,
  };
}
