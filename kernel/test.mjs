#!/usr/bin/env node
// test.mjs — Smoke test for prediction-studio.
// Runs three predictions through add → score → stats → list.

import { loadEnv } from "./lib/env.mjs";
import {
  predictionAddBackend,
  predictionScoreBackend,
  predictionStatsBackend,
  predictionListBackend,
} from "./backends.mjs";

await loadEnv(); // Wire env. No API keys required — pure local JSONL.

// ── 1. Add predictions ────────────────────────────────────────────────────────
const r1 = await predictionAddBackend.try({
  title: "RIG ships V21 by 2026-06-30",
  priorProbability: 0.65,
  currentProbability: 0.6,
  deadline: "2026-06-30",
  wouldChangeMind: "If no working ops-shell ships by 2026-06-15",
});
if (!r1.ok) throw new Error("add 1 failed: " + r1.error);
const id1 = r1.result.card_id;
console.log("Added prediction 1:", id1);

const r2 = await predictionAddBackend.try({
  title: "Phronema reaches 100 daily active sessions by 2026-07-31",
  priorProbability: 0.55,
  currentProbability: 0.55,
  deadline: "2026-07-31",
  wouldChangeMind: "If onboarding drop-off > 60% at day 3",
});
if (!r2.ok) throw new Error("add 2 failed: " + r2.error);
const id2 = r2.result.card_id;
console.log("Added prediction 2:", id2);

const r3 = await predictionAddBackend.try({
  title: "Apollo MCP bridge is live before next sync",
  priorProbability: 0.8,
  currentProbability: 0.8,
  deadline: "2026-12-15",
  wouldChangeMind: "If bridge 502s on first prod test",
});
if (!r3.ok) throw new Error("add 3 failed: " + r3.error);
const id3 = r3.result.card_id;
console.log("Added prediction 3:", id3);

// ── 2. Resolve prediction 2 (positive) and 3 (negative) ─────────────────────
const s2 = await predictionScoreBackend.try({ card_id: id2, outcome: 1 });
if (!s2.ok) throw new Error("score 2 failed: " + s2.error);
console.log("Resolved 2 (outcome=1) → Brier:", s2.result.brierScore.toFixed(4), "logLoss:", s2.result.logLoss.toFixed(4));

const s3 = await predictionScoreBackend.try({ card_id: id3, outcome: 0 });
if (!s3.ok) throw new Error("score 3 failed: " + s3.error);
console.log("Resolved 3 (outcome=0) → Brier:", s3.result.brierScore.toFixed(4), "logLoss:", s3.result.logLoss.toFixed(4));

// ── 3. Stats ─────────────────────────────────────────────────────────────────
const stats = await predictionStatsBackend.try({});
if (!stats.ok) throw new Error("stats failed: " + stats.error);
const st = stats.result;
console.log("\n--- Calibration Stats ---");
console.log(`n=${st.n}  brier=${st.brier?.toFixed(4) ?? "null"}  logLoss=${st.logLoss?.toFixed(4) ?? "null"}  accuracy=${st.accuracy !== null ? (st.accuracy * 100).toFixed(1) + "%" : "null"}`);
console.log(`calibration_error=${st.calibration_error?.toFixed(4) ?? "null"}  open=${st.open_count}  closed=${st.closed_count}  expired=${st.expired_count}`);

console.log("\n--- 10-Bucket Calibration Table ---");
const header = ["bucket", "n", "pred_avg", "actual_rate", "diff"];
console.log(header.map(h => h.padEnd(12)).join(""));
for (const b of st.buckets) {
  console.log([
    b.bucket.padEnd(12),
    String(b.n).padEnd(12),
    (b.predicted_avg !== null ? b.predicted_avg.toFixed(3) : "—").padEnd(12),
    (b.actual_rate   !== null ? b.actual_rate.toFixed(3)   : "—").padEnd(12),
    (b.diff          !== null ? b.diff.toFixed(3)          : "—").padEnd(12),
  ].join(""));
}

// ── 4. Open list ─────────────────────────────────────────────────────────────
const open = await predictionListBackend.try({ filter: "open" });
if (!open.ok) throw new Error("list open failed: " + open.error);
console.log(`\nOpen predictions: ${open.result.length}`);
for (const p of open.result) {
  console.log(`  [${p.card_id.slice(0, 8)}] ${p.title} | deadline=${p.deadline} | days_left=${p.time_to_resolve_days}`);
}

console.log("\nSmoke test passed.");
console.log("Validation tests live in tests/prediction-validation.test.mjs (run independently).");
