---
# ── BLOCK 1: IDENTITY & ROUTING ──
id: "RIG-PREDICTION-STUDIO-1000X"
title: "RIG Prediction Studio — Calibrated Forecasting Engine"
slug: "rig-prediction-studio"
type: "internal-tool"
status: "READY"
priority: "P1"
owner: "Mike Rodgers"
assigned_crew: "research"
effort_estimate: "L"
created: "2026-06-02"
updated: "2026-06-02"

rig_coordinate:
  level: 5
  diamond: "D3"
  bms_mode: "A1"        # deterministic scoring core; persona reasoning is A2 overlay
  step: "Q1"            # IQRSQPI — this is a Question/forecast engine
  archetype: "oracle"
  bms_score: 0.0

approval:
  external_side_effects: false   # scraping market data is a separate gated action
  paid_models: false
  destructive_actions: false
  public_action: false

depends_on: ["OmniScout (collection tasks)", "rig-app-studio (optional consumer)"]
---

# Build Card RIG-PREDICTION-STUDIO-1000X: Calibrated Forecasting Engine

> Forecast the future, score yourself honestly, and get measurably better every cycle.

## BLOCK 2 — WHY

**Goal**
Today the studio produces a probability from a 12-persona heuristic swarm and can score
itself once you resolve an outcome. The 1000x version anchors those personas in **real
data** (live prediction markets + research), implements the **full set of Consensus
techniques** the engine was designed around, and closes the loop automatically so
calibration improves without manual babysitting.

**JTBD**
When I face a decision under uncertainty ("will this deal close this quarter?", "will
RIG ship V21 by June 30?"), I want a calibrated probability I can trust — one that has
been scored against reality and gets better over time — so I can allocate effort to the
bets most likely to pay off.

**Target user** — RIG strategy/ops (decision support), and any RIG studio that needs a
"which thing should we build first" probability (App Studio, GTM).

**Success KPIs**
| # | KPI | Target | How measured |
| --- | --- | --- | --- |
| 1 | Calibration (Brier) on a held-out set | ≤ 0.18 | backtest harness over ≥ 100 resolved questions |
| 2 | Reliability curve deviation | ECE ≤ 0.05 | `runner calibration` over resolved set |
| 3 | Determinism of core scoring | byte-stable | run kernel + runner twice, diff |
| 4 | Live-prior coverage | ≥ 60% of market-type questions get a market prior | log of priors attached |
| 5 | Auto-resolution latency | < 24h after a watched market resolves | resolver log |

**10x → 1000x multiplier**
- Baseline: a gut probability, never scored. Wrong as often as right, no memory.
- 10x: a 12-persona ensemble with Brier self-scoring (today).
- 1000x: that ensemble **anchored in live market priors**, running the **full Consensus
  method stack** (extremizing, hierarchical + temporal aggregation, performance
  weighting, adversarial collaboration), with **automatic outcome resolution** and a
  **backtest harness** that proves the calibration number. The multiplier is *trust*:
  a forecast you can stake decisions on because it's measured, not asserted.

**Non-goals** — Not a trading bot. Not a general LLM oracle. Doesn't make decisions; it
quantifies them.

## BLOCK 3 — WHAT

**Capabilities**
- Deterministic scoring core (today): Brier/log/interval, Bayesian update, 10-bucket calibration, SQLite + JSONL stores.
- 12-persona swarm (today) → upgrade to **performance-weighted** ensembling.
- Live priors: pull market probabilities (Metaculus/Polymarket/Manifold) as the anchor.
- Consensus method stack: extremizing transform, hierarchical aggregation, time-decay weighting, adversarial collaboration round.
- Missing-information engine (today, `missing_info.py`) → wire to OmniScout to actually collect.
- Auto-resolver: watch a question's resolution source; record outcome + re-weight.
- Backtest harness: replay historical resolved questions → publish calibration.

**Architecture**
```
question ─▶ [market prior?] ─▶ [12-persona swarm] ─▶ [extremize + perf-weight ensemble] ─▶ p_true
                 │ (Metaculus/Polymarket/Manifold)                    │
   [missing_info ranks gaps] ─▶ [OmniScout collects] ─▶ evidence ─▶ [Bayesian update]
                 │                                                     │
   resolution source ─▶ [auto-resolver] ─▶ [Brier score] ─▶ [re-weight personas] ─▶ better next time
```

**Tech stack & constraints**
- MUST: Python (engine/runner), Node (kernel), Next.js (ui). Deterministic core, no keys.
- MUST NOT: paid model routing; non-reproducible scoring.
- Live data is a SEPARATE gated action (external fetch) with its own approval.

**Interfaces**
- `python -m runner predict --question "…" --horizon N` → {p_true, confidence, persona_votes, …}
- `python -m runner record-outcome --id … --outcome 0|1`
- `python -m runner calibration | list`
- engine: `from engine import scoring, ensemble, priors, missing_info`
- kernel: `node kernel/test.mjs`; backends for JSONL store.

**Integration points** — OmniScout (collection), RIG mesh (route forecasts), App Studio
(build-priority scores), UI cockpit.

## BLOCK 4 — HOW

### Phase 1 — Unify the three scorers (Gate 02)
1. One scoring interface over engine (pydantic) + kernel (node) + runner (sqlite); pick the canonical store.
- **Gate:** identical Brier on the same inputs across all three.

### Phase 2 — Live market priors (Gate 05, gated fetch)
2. `engine/priors_live.py` — pull Metaculus/Polymarket/Manifold probabilities as priors.
- **Gate:** ≥ 60% of market-type questions get a real prior; fetch is approval-gated, cached.

### Phase 3 — Consensus method stack (Gate 07)
3. Implement extremizing, hierarchical + temporal aggregation, performance weighting, adversarial-collaboration round. Cross-reference `docs/capability-gap-backlog.md`.
- **Gate:** backtest Brier improves vs. the plain Brier-weighted baseline.

### Phase 4 — Auto-resolver + backtest harness (Gate 09)
4. `runner/resolver.py` watches resolution sources; `backtest/` replays historical sets.
- **Gate:** published calibration (Brier ≤ 0.18, ECE ≤ 0.05) on ≥ 100 resolved questions.

**Reference implementations** — the existing `engine/scoring.py` (already has the
formulas), `missing_info.py` (already ranks gaps), the kernel calibration table.

## BLOCK 5 — PROOF (Definition of Done)

**DoD checklist**
- [ ] core scoring byte-stable across runs
- [ ] ≥ 60% market-type questions get a live prior
- [ ] Consensus stack improves backtest Brier vs baseline
- [ ] auto-resolver records ≥ 1 real outcome end-to-end
- [ ] published calibration meets targets

**Acceptance tests**
| Command | Expected |
| --- | --- |
| `python -m runner predict --question "…" --horizon 30` | JSON with p_true∈[0.03,0.97], 12 votes |
| `node kernel/test.mjs` | "Smoke test passed." |
| `python -m pytest runner/tests -q` | 8 passed |
| `python backtest/run.py --set historical` | Brier ≤ 0.18, ECE ≤ 0.05 |

**Proof artifacts** — calibration report JSON, backtest results, resolver log, prior-coverage log.

## BLOCK 6 — GUARDRAILS
- **Safety:** market data is untrusted — validate ranges [0,1], never execute fetched content.
- **Approval-required:** any live fetch (markets/news) is an external side effect → gated + cached.
- **Secrets:** market API keys via env only (`.env.example`), never committed.
- **Cost:** no paid models; persona reasoning uses local/free first.
- **Rollback:** stores are append-only JSONL + SQLite; a bad run is a row to delete, not a corruption.

## BLOCK 7 — CONTEXT
Consensus research review (518→189→50 papers): Gneiting & Raftery 2007, Atanasov 2017,
Paleka 2024. Engine derived in `engine/core.py`. Originally extracted and unified from
four internal RIG studio sources during a 2026-06-02 inventory.

---

# UPGRADED PERSONA + GATE PROMPTS (the 1000x lift)

> The runner today computes persona votes heuristically. The 1000x lift gives each of the
> 12 personas a real reasoning prompt (local/free model, temperature 0, STRICT JSON),
> anchored to the market prior when one exists. The heuristic vote is always the fallback.
> Every persona returns a probability AND its single strongest reason, so the swarm is
> auditable. Personas are deliberately adversarial to each other — that diversity is what
> calibrates the ensemble.

## Shared persona contract
```
SYSTEM: You are {PERSONA} on a 12-member forecasting panel. You output a probability in
[0,1] that the QUESTION resolves YES by the horizon, plus your single strongest reason
and what would change your mind. You reason from YOUR lens only — do not average toward
the group. If a MARKET_PRIOR is given, treat it as a strong anchor and justify any
deviation. STRICT JSON: {p: float, reason: str, would_change_mind: str, confidence: float}.
INPUT: question, horizon_days, market_prior (nullable), evidence[] (nullable).
```

## The 12 lenses (each replaces "{PERSONA}" + appends its bias)
```
Founder      — bias to ambition; weight what a motivated team can pull off; discount inertia.
CFO          — bias to constraints; weight runway, cost, and what the budget actually allows.
CMO          — weight demand, distribution, and whether anyone will notice or care.
Operator     — weight execution reality: dependencies, handoffs, who actually does the work.
Skeptic      — actively try to make the NO case; surface the failure mode others ignore.
Engineer     — weight technical feasibility, hidden complexity, and integration risk.
Designer      — weight UX/quality bar; will it be good enough to count as "done"?
Customer     — weight whether the end user's job actually gets solved by the deadline.
Competitor   — weight what rivals/market forces do that helps or blocks this.
Investor     — weight the outside-view base rate for bets like this one; reference class.
Press        — weight visibility/narrative: would this be credible if announced?
Mike-himself — weight Mike's track record, current priorities, and stated intent for THIS item.
```

## GATE PROMPTS

### Extremizing / recalibration transform (Consensus technique — deterministic)
```
Given the swarm's mean probability p̄ and the inter-persona variance, apply the
extremizing transform p* = p̄^a / (p̄^a + (1-p̄)^a) with a tuned on the backtest set
(typical a∈[1.5,3]). Rationale: independent calibrated forecasters' average is
under-confident; extremizing corrects toward the truth. Clamp p* to [0.03, 0.97].
Emit {p_raw, p_extremized, a_used} for audit.
```

### Performance-weighted ensemble (replaces flat Brier weights)
```
Weight each persona by its historical accuracy: w_i = exp(-k · mean_brier_i), normalized.
New/unscored personas get the median weight. Recompute after every resolution. Emit the
weight vector with the prediction so the ensemble is fully auditable.
```

### Missing-information gate (wire to OmniScout)
```
SYSTEM: You rank what to learn next to most improve this forecast. Score each candidate
info item by Information-Gap = (forecast_importance × current_uncertainty ×
expected_probability_shift × actionability) / collection_cost. Output the top 3 as
OmniScout collection tasks: {query, source_hint, why_it_moves_the_forecast,
expected_shift}. Only request collection if expected_shift > 0.05 — otherwise return
"sufficient information".
```

### Auto-resolver gate
```
SYSTEM: You decide whether a question has resolved. Given the question, its resolution
criteria, and fetched evidence from the watched source, return {resolved: bool,
outcome: 0|1|null, match_quality: exact|close|weak, evidence_url}. Resolve YES/NO only on
exact|close match; weak ⇒ leave open and flag for human. Never guess an outcome to close
a loop — an unresolved question stays open.
```

### Final calibration judge (the cost-capped A2 judge)
```
SYSTEM: You audit a completed forecast before it's stored. PASS only if: p_true∈[0.03,0.97],
all 12 personas voted, the market prior (if any) was considered, and the reasoning set is
non-degenerate (not all 12 identical). Otherwise FAIL with the defect. STRICT JSON
{verdict: pass|fail, defects[]}. A forecast that didn't consider an available market prior
is a FAIL.
```
