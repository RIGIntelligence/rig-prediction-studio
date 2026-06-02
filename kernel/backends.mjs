// backends.mjs — Capability-router backends for prediction-studio.

import { randomUUID } from "node:crypto";
import { loadPredictions, savePrediction, resolveOutcome, updatePrediction } from "./store.mjs";
import { aggregate } from "./brier.mjs";
import { tenBuckets, calibrationError } from "./calibration.mjs";
import { openPredictions, closedPredictions, expiredPredictions } from "./outcomes.mjs";

function todayUtc() {
  return new Date().toISOString().slice(0, 10);
}

// ── validation helpers ──────────────────────────────────────────────────────
function isFiniteNumber(x) {
  return typeof x === "number" && Number.isFinite(x);
}

function inRange01(x) {
  return isFiniteNumber(x) && x >= 0 && x <= 1;
}

function fail(field, msg) {
  return { ok: false, error: msg, field };
}

/**
 * Validate prediction.add payload. Returns either { ok: true, normalized }
 * with cleaned fields, or { ok: false, error, field } on failure.
 */
export function validateAddPayload(payload = {}) {
  // title — required, 5..280 chars
  const title = typeof payload.title === "string" ? payload.title.trim() : "";
  if (!title) return fail("title", "title required");
  if (title.length < 5) return fail("title", "title must be >= 5 chars");
  if (title.length > 280) return fail("title", "title must be <= 280 chars");

  // body — optional, <= 8KB
  let body = null;
  if (payload.body !== undefined && payload.body !== null) {
    if (typeof payload.body !== "string") return fail("body", "body must be a string");
    if (Buffer.byteLength(payload.body, "utf8") > 8 * 1024) return fail("body", "body must be <= 8KB");
    body = payload.body;
  }

  // priorProbability — required-ish (default 0.5 if absent), in [0,1] (clamp + warn if OOR)
  let prior = payload.priorProbability;
  const warnings = [];
  if (prior === undefined || prior === null) {
    return fail("priorProbability", "priorProbability required");
  }
  if (!isFiniteNumber(prior)) return fail("priorProbability", "priorProbability must be a finite number");
  if (!inRange01(prior)) {
    const clamped = Math.max(0, Math.min(1, prior));
    if (prior < 0 || prior > 1) {
      // Reject hard out-of-range values to surface caller bugs.
      return fail("priorProbability", `priorProbability must be in [0,1] (got ${prior})`);
    }
    prior = clamped;
    warnings.push(`priorProbability clamped to ${clamped}`);
  }

  // currentProbability — optional, [0,1] or null. Default to prior.
  let current = payload.currentProbability;
  if (current === undefined) current = prior;
  if (current !== null) {
    if (!isFiniteNumber(current)) return fail("currentProbability", "currentProbability must be a finite number or null");
    if (!inRange01(current)) return fail("currentProbability", `currentProbability must be in [0,1] (got ${current})`);
  }

  // deadline — required, ISO string, parse-able, not in past.
  if (!payload.deadline) return fail("deadline", "deadline required");
  if (typeof payload.deadline !== "string") return fail("deadline", "deadline must be an ISO string");
  const d = new Date(payload.deadline);
  if (Number.isNaN(d.getTime())) return fail("deadline", "deadline not parse-able as Date");
  const todayStart = new Date(todayUtc() + "T00:00:00Z");
  if (d < todayStart) return fail("deadline", "deadline cannot be in the past");

  // wouldChangeMind — optional. If a number → in [0,1]. If a string → kept as-is (legacy).
  let wcm = payload.wouldChangeMind;
  if (wcm !== undefined && wcm !== null) {
    if (typeof wcm === "number") {
      if (!isFiniteNumber(wcm) || !inRange01(wcm)) return fail("wouldChangeMind", "wouldChangeMind must be in [0,1] when numeric");
    } else if (typeof wcm !== "string") {
      return fail("wouldChangeMind", "wouldChangeMind must be number in [0,1] or descriptive string");
    }
  } else {
    wcm = null;
  }

  // outcome — disallowed on add (only valid on resolved predictions via prediction.score).
  if (payload.outcome !== undefined && payload.outcome !== null) {
    return fail("outcome", "outcome is only valid on resolved predictions (use prediction.score after deadline)");
  }

  return {
    ok: true,
    normalized: { title, body, priorProbability: prior, currentProbability: current, deadline: payload.deadline, wouldChangeMind: wcm },
    warnings,
  };
}

// ── prediction.score ─────────────────────────────────────────────────────────
// Resolve an existing prediction's outcome and compute its Brier + logLoss.
export const predictionScoreBackend = {
  id: "prediction-studio-score",
  supports: ["prediction.score"],
  available() { return { ok: true }; },
  async try(payload = {}) {
    const { card_id, outcome } = payload;
    if (!card_id) return { ok: false, error: "card_id required", field: "card_id" };
    if (outcome !== 0 && outcome !== 1) return { ok: false, error: "outcome must be 0 or 1", field: "outcome" };
    try {
      const card = await resolveOutcome(card_id, outcome);
      return { ok: true, result: card };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  },
};

// ── prediction.stats ─────────────────────────────────────────────────────────
export const predictionStatsBackend = {
  id: "prediction-studio-stats",
  supports: ["prediction.stats"],
  available() { return { ok: true }; },
  async try(_payload = {}) {
    try {
      const all    = await loadPredictions();
      const closed = closedPredictions(all);
      const open   = openPredictions(all);
      const expired = expiredPredictions(all);

      const scoreable = closed.map(p => ({
        predicted: p.currentProbability ?? p.priorProbability ?? 0.5,
        outcome:   p.outcome,
      }));

      const stats   = aggregate(scoreable);
      const buckets = tenBuckets(scoreable);
      const cal_err = calibrationError(buckets);

      return {
        ok: true,
        result: {
          n:                 stats.n,
          brier:             stats.brier,
          logLoss:           stats.logLoss,
          accuracy:          stats.accuracy,
          buckets,
          calibration_error: cal_err,
          open_count:        open.length,
          closed_count:      closed.length,
          expired_count:     expired.length,
        },
      };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  },
};

// ── prediction.list ──────────────────────────────────────────────────────────
export const predictionListBackend = {
  id: "prediction-studio-list",
  supports: ["prediction.list"],
  available() { return { ok: true }; },
  async try(payload = {}) {
    try {
      const all    = await loadPredictions();
      const filter = payload.filter || "all";
      let result;
      switch (filter) {
        case "open":    result = openPredictions(all);    break;
        case "closed":  result = closedPredictions(all);  break;
        case "expired": result = expiredPredictions(all); break;
        default:        result = all;
      }
      return { ok: true, result };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  },
};

// ── prediction.add ───────────────────────────────────────────────────────────
// Write a new prediction card to today's JSONL. Strict input validation.
export const predictionAddBackend = {
  id: "prediction-studio-add",
  supports: ["prediction.add"],
  available() { return { ok: true }; },
  async try(payload = {}) {
    const v = validateAddPayload(payload);
    if (!v.ok) return v;
    try {
      const card = {
        kind:               "prediction",
        card_id:            randomUUID(),
        created_at:         new Date().toISOString(),
        title:              v.normalized.title,
        body:               v.normalized.body,
        priorProbability:   v.normalized.priorProbability,
        currentProbability: v.normalized.currentProbability,
        deadline:           v.normalized.deadline,
        evidence:           Array.isArray(payload.evidence) ? payload.evidence : [],
        wouldChangeMind:    v.normalized.wouldChangeMind,
        revisions:          [],
        outcome:            null,
        brierScore:         null,
        logLoss:            null,
        resolved_at:        null,
      };
      await savePrediction(card);
      const out = { card_id: card.card_id, created_at: card.created_at };
      if (v.warnings.length) out.warnings = v.warnings;
      return { ok: true, result: out };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  },
};

// ── prediction.update ────────────────────────────────────────────────────────
// Update currentProbability of an open prediction. Appends to `revisions` so
// the calibration trail is preserved for Brier scoring.
export const predictionUpdateBackend = {
  id: "prediction-studio-update",
  supports: ["prediction.update"],
  available() { return { ok: true }; },
  async try(payload = {}) {
    const { card_id, currentProbability, reason } = payload;
    if (!card_id) return fail("card_id", "card_id required");
    if (currentProbability === undefined || currentProbability === null) {
      return fail("currentProbability", "currentProbability required");
    }
    if (!isFiniteNumber(currentProbability)) {
      return fail("currentProbability", "currentProbability must be a finite number");
    }
    if (!inRange01(currentProbability)) {
      return fail("currentProbability", `currentProbability must be in [0,1] (got ${currentProbability})`);
    }
    if (reason !== undefined && reason !== null && typeof reason !== "string") {
      return fail("reason", "reason must be a string");
    }
    try {
      const updated = await updatePrediction(card_id, {
        currentProbability,
        revision: {
          at: new Date().toISOString(),
          currentProbability,
          reason: reason || null,
        },
      });
      return { ok: true, result: updated };
    } catch (err) {
      return { ok: false, error: err.message };
    }
  },
};
