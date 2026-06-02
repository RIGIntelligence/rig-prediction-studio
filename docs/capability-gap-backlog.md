# RIG Prediction Studio — Capability Gap Backlog

Cross-referenced against the Consensus research review the engine was built from
(518→189→50 papers; Gneiting & Raftery 2007, Atanasov 2017, Paleka 2024) by auditing
the actual code in `engine/` against the techniques those papers prescribe.

## Already implemented (don't rebuild)
| Technique | Where |
|---|---|
| Proper scoring rules (Brier, log, interval, sharpness, skill score) | `engine/scoring.py` |
| Calibration buckets + Expected Calibration Error | `engine/scoring.py` |
| Bayesian updating (likelihood ratios, sequential update) | `engine/scoring.py` |
| **Extremizing transform** | `engine/scoring.py::extremized_ensemble` |
| Weighted + simple ensembles | `engine/scoring.py` |
| Market-prior extraction + reference-class base rates | `engine/scoring.py::extract_market_prior`, `find_base_rate`, `validate_market_match` |
| Information-gap scoring + missing-info engine | `engine/missing_info.py` |
| Causal thesis trees, friction analysis, postmortems | `engine/core.py` |
| Monte Carlo, wargaming, cross-impact, sensitivity | `engine/ensemble.py` |
| 12-persona swarm + per-persona Brier self-scoring | `runner/studio_v2.py` |

## Missing / partial — ranked by information-gap value (highest first)

| # | Gap | Consensus basis | Effort | Why it moves calibration |
|---|---|---|---|---|
| 1 | **Live market-prior fetch** — the engine *parses* a prior but nothing *fetches* one. No connector to Metaculus / Polymarket / Manifold. | Atanasov: market priors beat unanchored human forecasts | M | Anchors every market-type question in the crowd's calibrated probability — the single biggest accuracy lever. |
| 2 | **Performance-weighted ensembling** — runner uses flat Brier weights; no exp-decay accuracy weighting, new personas not handled. | Atanasov (GJP): weight by track record | S | Good forecasters dominate; bad ones stop dragging the mean. |
| 3 | **Temporal / time-decay weighting** — `time_decay` absent. Old evidence weighted equal to fresh. | Forecasting-under-drift literature | S | Recent signal is more predictive near resolution. |
| 4 | **Hierarchical aggregation** — `hierarch` absent. No grouping of correlated personas/sources before averaging. | Hierarchical Bayesian aggregation | M | Stops correlated lenses from triple-counting the same signal. |
| 5 | **Automatic outcome resolution** — resolution is manual (`record-outcome`). No watcher on a resolution source. | Closed-loop calibration requires resolution | M | Without auto-resolution the loop never closes at scale → no real calibration data. |
| 6 | **Backtest harness** — no replay over historical resolved questions; the calibration number is unproven. | You can't claim calibration you didn't measure | M | Turns "trust me" into a published Brier/ECE. |
| 7 | **Full adversarial-collaboration round** — Skeptic exists as a lens but there's no structured red/blue exchange that updates votes. | Adversarial collaboration reduces bias | M | Surfaces the failure mode the bullish majority ignores. |
| 8 | **Unify the three scorers** — pydantic engine, Node kernel, SQLite runner score in parallel with no shared interface. | — (engineering) | M | One source of truth; no drift between layers. |

## Sequencing
Do 1 → 2 → 3 (highest leverage, lowest effort) before 4–8. Items 1 and 5 require the
gated scraping layer (`docs/scraping-data-plan.md`); 2, 3, 7 are pure code on existing data.
