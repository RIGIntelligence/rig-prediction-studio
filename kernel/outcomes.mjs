// outcomes.mjs — Open/closed/expired classification + time_to_resolve_days.

const MS_PER_DAY = 86_400_000;

function today() {
  return new Date().toISOString().slice(0, 10);
}

function daysBetween(isoA, isoB) {
  return Math.round((new Date(isoB) - new Date(isoA)) / MS_PER_DAY);
}

/**
 * Predictions with no outcome and deadline >= today (or no deadline).
 * Adds time_to_resolve_days (null if no deadline).
 */
export function openPredictions(predictions) {
  const t = today();
  return predictions
    .filter(p => p.outcome == null && (!p.deadline || p.deadline >= t))
    .map(p => ({
      ...p,
      time_to_resolve_days: p.deadline ? daysBetween(t, p.deadline) : null,
    }));
}

/**
 * Predictions with a resolved outcome (0 or 1).
 */
export function closedPredictions(predictions) {
  return predictions.filter(p => p.outcome != null);
}

/**
 * Predictions with no outcome whose deadline is strictly before today.
 */
export function expiredPredictions(predictions) {
  const t = today();
  return predictions.filter(p => p.outcome == null && p.deadline && p.deadline < t);
}
