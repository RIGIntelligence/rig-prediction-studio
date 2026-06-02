// packages/prediction-studio/bulk-score.mjs
//
// C5 — prediction.bulk_score capability.
//
// Scans all predictions whose `deadline` has passed but whose `outcome` is
// still null and returns the list so they can be resolved (manually or via
// the morning brief). Once Mike assigns an outcome, the existing
// `prediction.score` intent fires to compute Brier + logloss.

/**
 * @typedef {{
 *   id: string,
 *   title: string,
 *   deadline: string,   // ISO
 *   prior: number,      // 0..1
 *   current?: number,   // 0..1 (latest belief)
 *   outcome?: boolean|null,
 *   resolved_at?: string|null
 * }} Prediction
 *
 * @typedef {{
 *   listOverdue: (nowISO: string) => Promise<Prediction[]>,
 *   setOutcome: (id: string, outcome: boolean|"uncertain") => Promise<void>,
 *   score: (id: string) => Promise<{ brier: number, logloss: number }>,
 * }} PredictionStore
 */

/**
 * List predictions overdue + unresolved.
 * @param {PredictionStore} store
 * @param {Date} [now]
 */
export async function listOverduePredictions(store, now = new Date()) {
  const list = await store.listOverdue(now.toISOString());
  return list
    .filter((p) => p.outcome === null || p.outcome === undefined)
    .map((p) => ({
      id: p.id,
      title: p.title,
      deadline: p.deadline,
      prior: p.prior,
      current: p.current ?? p.prior,
      overdue_days: Math.max(0, Math.floor((now.getTime() - new Date(p.deadline).getTime()) / 86400000)),
    }))
    .sort((a, b) => b.overdue_days - a.overdue_days);
}

/**
 * Resolve a prediction outcome and fire prediction.score.
 * @param {PredictionStore} store
 * @param {string} id
 * @param {boolean|"uncertain"} outcome
 */
export async function resolvePrediction(store, id, outcome) {
  if (!['true', 'false', true, false, 'uncertain'].includes(outcome) && typeof outcome !== 'boolean') {
    throw new Error(`invalid outcome: ${outcome}`);
  }
  const normalized = outcome === 'true' ? true : outcome === 'false' ? false : outcome;
  await store.setOutcome(id, normalized);
  if (typeof normalized === 'boolean') {
    return await store.score(id);
  }
  return { skipped: 'uncertain' };
}

/**
 * Build the morning-brief snippet.
 * @param {PredictionStore} store
 */
export async function briefSection(store, now = new Date()) {
  const overdue = await listOverduePredictions(store, now);
  if (overdue.length === 0) {
    return { title: 'Predictions to resolve', body: 'No overdue predictions. Calibration on track.', count: 0 };
  }
  const lines = overdue.slice(0, 20).map((p) => {
    return `- [${p.id}] ${p.title} (prior ${(p.prior * 100).toFixed(0)}%, now ${(p.current * 100).toFixed(0)}%) — ${p.overdue_days}d overdue`;
  });
  return {
    title: 'Predictions to resolve',
    body: lines.join('\n'),
    count: overdue.length,
  };
}

export default { listOverduePredictions, resolvePrediction, briefSection };

// ── Capability-router backends (wired into registry.mjs) ────────────────────
// Adapter bridges to the JSONL prediction store.
async function getPredictionStoreAdapter() {
  const { loadPredictions, resolveOutcome } = await import('./store.mjs');
  const { expiredPredictions } = await import('./outcomes.mjs');
  return {
    listOverdue: async (_nowISO) => {
      const all = await loadPredictions();
      // expiredPredictions = unresolved + deadline < today. Map JSONL fields to
      // the {prior, current, deadline} shape bulk-score expects.
      return expiredPredictions(all).map((p) => ({
        id: p.card_id,
        title: p.title,
        deadline: p.deadline,
        prior: p.priorProbability ?? 0.5,
        current: p.currentProbability ?? p.priorProbability ?? 0.5,
        outcome: p.outcome ?? null,
      }));
    },
    setOutcome: async (id, outcome) => {
      const numeric = outcome === true ? 1 : outcome === false ? 0 : null;
      if (numeric === null) return; // "uncertain" → skip persist
      await resolveOutcome(id, numeric);
    },
    score: async (id) => {
      const all = await loadPredictions();
      const card = all.find((p) => p.card_id === id);
      if (!card) throw new Error(`card_id not found: ${id}`);
      return { brier: card.brierScore, logloss: card.logLoss };
    },
  };
}

export const bulkScoreBackend = {
  id: 'prediction-bulk-score',
  supports: ['prediction.bulk_score'],
  available() { return { ok: true }; },
  async try(payload = {}) {
    try {
      const store = await getPredictionStoreAdapter();
      const now = payload?.now ? new Date(payload.now) : new Date();
      const overdue = await listOverduePredictions(store, now);
      return { ok: true, result: { count: overdue.length, overdue } };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  },
};

export const predictionResolveBackend = {
  id: 'prediction-resolve',
  supports: ['prediction.resolve'],
  available() { return { ok: true }; },
  async try(payload = {}) {
    try {
      const { id, outcome } = payload || {};
      if (!id) return { ok: false, error: 'id required' };
      if (outcome === undefined || outcome === null) return { ok: false, error: 'outcome required (true|false|"uncertain")' };
      const store = await getPredictionStoreAdapter();
      const result = await resolvePrediction(store, id, outcome);
      return { ok: true, result };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  },
};

export const predictionBriefSectionBackend = {
  id: 'prediction-brief-section',
  supports: ['prediction.brief_section'],
  available() { return { ok: true }; },
  async try(payload = {}) {
    try {
      const store = await getPredictionStoreAdapter();
      const now = payload?.now ? new Date(payload.now) : new Date();
      const result = await briefSection(store, now);
      return { ok: true, result };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  },
};
