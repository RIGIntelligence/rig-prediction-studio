# RIG Prediction Studio

**A closed-loop probabilistic decision system.** Ask it a question about the future;
a 12-persona Brier-calibrated swarm produces a probability, the system stores it, and
when the outcome resolves it scores itself and re-weights the personas so the next
forecast is better calibrated. The forecasting math is derived from a structured
research review (518 papers screened → 189 eligible → **50 included**; Gneiting &
Raftery 2007, Atanasov et al. 2017, Paleka et al. 2024).

Extracted from four places it was scattered across the RIG monorepos and unified into
one repo. The deterministic core (engine, kernel, runner) needs **no API keys** and
runs offline.

---

## What it is — four layers, one capability

```
            ┌── engine/  Python "brain": scoring rules, Bayesian update, ensembles,
            │            market priors, causal thesis trees, information-gap scoring
question ─▶ ├── runner/  12-persona swarm → Brier-weighted ensemble → SQLite, self-scoring
            ├── kernel/  zero-dep Node math: Brier, log-loss, 10-bucket calibration, store
            └── ui/      Next.js 16 cockpit: forecasts · scenarios · calibration · predictions
```

- **engine/** (961 LOC Python) — the Consensus-derived brain. `core.py` (pydantic schemas, Bayesian updating, evidence updates, causal thesis trees), `scoring.py` (Brier, log, interval, calibration error, information-gap), `ensemble.py`, `priors.py` (prediction-market priors), `missing_info.py` (ranks what to go learn next + emits OmniScout collection tasks).
- **runner/** (PredictionStudioV2, stdlib-only) — a 12-persona swarm (Founder, CFO, CMO, Operator, Skeptic, Engineer, Designer, Customer, Competitor, Investor, Press, Mike-himself). Each persona votes; votes are Brier-weighted into an ensemble; predictions persist in SQLite; resolving an outcome re-weights the personas. Standalone CLI included.
- **kernel/** (844 LOC Node, zero deps) — pure scoring math + a JSONL prediction store with a passing smoke test.
- **ui/** (1180 LOC Next.js 16 / React 19) — forecast/scenario/calibration/predictions pages, ProbabilityGauge, calibration charts.

## What it currently has (verified working)

- ✅ `python -m runner predict --question "…" --horizon 30` — runs the real 12-persona swarm, returns `p_true`, `confidence`, per-persona votes, swarm std; persists to SQLite.
- ✅ `python -m runner record-outcome --id … --outcome 1` — resolves a prediction and updates Brier weights.
- ✅ `python -m runner calibration` / `list` — calibration report + history.
- ✅ Runner test suite: **8/8 pass**.
- ✅ Kernel smoke test passes — Brier, log-loss, 10-bucket calibration table, open/closed/expired bucketing, JSONL store (repo-local, `PREDICTION_STORE_DIR` override).
- ✅ Engine: all modules import; full scoring-rule + Bayesian-update + information-gap library.
- ✅ Next.js UI scaffold (forecasts/scenarios/calibration/predictions).
- ✅ Optional RIG-mesh integration (`runner/integrations/mesh_studio.py`) for routing forecasts across the fleet — imported best-effort, absent gracefully.

## What it doesn't have (gaps → see `docs/` + the build card)

- ❌ **No live data ingestion** — persona estimates are heuristic; there's no feed from real prediction markets (Metaculus, Polymarket, Manifold) to anchor priors. (See `docs/scraping-data-plan.md`.)
- ❌ **Consensus techniques only partially implemented** — of the 50 included papers, several methods are missing: extremizing/recalibration transforms, hierarchical/temporal aggregation, adversarial collaboration, performance-weighted (not just Brier-weighted) ensembling. (See `docs/capability-gap-backlog.md`.)
- ❌ Engine, kernel, and runner are **three parallel scorers** not yet unified behind one interface (Python pydantic brain vs Node JSONL kernel vs stdlib SQLite runner).
- ❌ UI is a scaffold — not wired to the runner's SQLite or the kernel's JSONL store.
- ❌ No automated outcome resolution (manual `record-outcome`); no resolver that watches markets/news.
- ❌ No backtest harness over historical resolved questions to measure real calibration.

---

## Quickstart

```bash
# make a forecast (real swarm, no keys, no network)
python -m runner predict --question "RIG ships V21 by 2026-06-30" --horizon 30

# later, resolve it and let the studio re-calibrate
python -m runner record-outcome --id <prediction_id> --outcome 1
python -m runner calibration

# kernel math smoke test
cd kernel && node test.mjs

# engine + runner tests
python -m pytest runner/tests -q
```

## Layout

```
engine/    Python Consensus brain (scoring, ensembles, priors, missing-info)
kernel/    zero-dep Node Brier/calibration math + JSONL store
runner/    PredictionStudioV2 swarm + standalone CLI
  integrations/mesh_studio.py   RIG-mesh routing (optional)
ui/        Next.js 16 cockpit
cards/     the 1000x build card
docs/      capability + scraping/data plans
```

## Provenance
Extracted 2026-06-02 and unified from: `strategy-studio` (engine),
`rig-lab/phronema` (kernel), `rig-os/apps/prediction-studio` (ui),
`Startup-Intelligence-OS/services/studios/prediction` (runner). The
`/rig-forecast-studio` skill pointed at a `rig_forecast_studio.py` runner that never
existed — this repo's `runner/` is the real entry. See
`../Startup-Intelligence-OS/docs/assessment/2026-06-02-studio-inventory.md`.
