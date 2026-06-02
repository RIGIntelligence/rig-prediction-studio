# RIG Prediction Studio — Scraping & Data Plan

What data the studio needs to go from "heuristic swarm" to "calibrated, market-anchored
forecaster," how much, where it comes from, who collects it, and who consumes it.

## How much data

| Tier | Contents | Raw size | Curated size | Refresh |
|---|---|---|---|---|
| Cold start | Resolved question history (for backtest) + reference-class base rates | 1–3 GB | 200–400 MB | one-time |
| Live priors | Current open markets + price snapshots | ~50–150 MB | ~20–50 MB | hourly–daily |
| Resolution feed | News/RSS/source pages for auto-resolution | streaming | logs only | continuous |
| Research enrichment | Consensus / Semantic Scholar metadata for the 50-paper method set + new evidence | tens of MB | < 20 MB | weekly |

**Bottom line:** ~1–3 GB to cold-start the backtest, then ~50–150 MB/refresh for live
priors. Curated working set stays under ~500 MB. This fits the 48GB box easily and needs
no cloud store.

## Where to scrape (named sources)

| Source | What | Access | Notes |
|---|---|---|---|
| **Metaculus** | Calibrated community forecasts + resolutions | Public API (JSON) | Best calibration source; ~10k+ questions with resolution history. |
| **Manifold Markets** | Play-money markets + full data dump | Public API + bulk dump | Whole-history dump (~1–2 GB) is ideal for the backtest set. |
| **Polymarket** | Real-money market prices | Public API / subgraph | Strong priors for finance/politics/tech-ship questions. |
| **Semantic Scholar / Consensus** | Reference-class base rates + method papers | S2 API (`S2_API_KEY`) | Enriches `find_base_rate`; the 50-paper method set. |
| **News / RSS / press pages** | Resolution evidence | RSS + fetch | For the auto-resolver only; per-question watched source. |

## Agents (collectors)

| Agent | Job | Output → |
|---|---|---|
| `markets-collector` (one adapter per platform) | Pull open + resolved markets, normalize to `MarketPrior` | engine `priors_live` cache (JSONL) |
| `resolver-watcher` | Watch a question's resolution source; emit outcome | `runner record-outcome` |
| `research-enricher` (OmniScout task) | Fetch base rates + evidence for top info-gap items | engine `EvidenceUpdate` → Bayesian update |

These map directly onto the existing `missing_info.py` OmniScout-task interface — it
already *ranks* what to collect; these agents *do* the collection.

## Applications (consumers)

- **engine** — `extract_market_prior` / `find_base_rate` consume the markets cache as the anchor.
- **runner** — the swarm ensemble uses the market prior as a strong prior; resolver closes the loop.
- **kernel** — backtest harness replays the resolved-question set through the scoring math.
- **ui** — calibration + scenarios pages visualize live priors and reliability curves.

## Guardrails
- Every fetch is an **external side effect → approval-gated** (per RIG doctrine) and **cached** so re-runs are deterministic.
- Validate all fetched probabilities ∈ [0,1]; never execute fetched content.
- API keys via `.env` only (`METACULUS_API_TOKEN`, `POLYMARKET_API_KEY`, `MANIFOLD_API_KEY`, `S2_API_KEY`) — never committed.
- Respect each platform's rate limits + ToS; prefer official bulk dumps over scraping HTML.
