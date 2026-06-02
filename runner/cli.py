"""Standalone CLI for RIG Prediction Studio (PredictionStudioV2).

Self-contained: stdlib only, no monorepo dependency. SQLite-backed.

Usage:
    python -m runner predict --question "RIG ships V21 by 2026-06-30" --horizon 30
    python -m runner record-outcome --id <prediction_id> --outcome 1
    python -m runner calibration
    python -m runner list [--resolved] [--limit 50]
"""
from __future__ import annotations

import argparse
import json
import sys

from .studio_v2 import PredictionStudioV2


def _emit(payload: object) -> None:
    print(json.dumps(payload, indent=2, default=str))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="runner",
        description="RIG Prediction Studio — Brier-calibrated 12-persona forecast swarm.",
    )
    parser.add_argument(
        "--db",
        default=None,
        help="SQLite db path (default: repo-local predictions.db).",
    )
    sub = parser.add_subparsers(dest="cmd")

    p_pred = sub.add_parser("predict", help="Run the swarm and store a prediction.")
    p_pred.add_argument("--question", required=True)
    p_pred.add_argument("--horizon", type=int, default=30, help="Horizon in days.")

    p_out = sub.add_parser("record-outcome", help="Resolve a prediction.")
    p_out.add_argument("--id", required=True, dest="prediction_id")
    p_out.add_argument("--outcome", required=True, type=int, choices=[0, 1])

    sub.add_parser("calibration", help="Print the calibration report.")

    p_list = sub.add_parser("list", help="List predictions.")
    p_list.add_argument("--resolved", action="store_true")
    p_list.add_argument("--limit", type=int, default=50)

    args = parser.parse_args(argv if argv is not None else sys.argv[1:])
    if not args.cmd:
        parser.print_help()
        return 2

    with PredictionStudioV2(db_path=args.db) as studio:
        if args.cmd == "predict":
            _emit(studio.predict(args.question, horizon_days=args.horizon))
        elif args.cmd == "record-outcome":
            _emit(studio.record_outcome(args.prediction_id, args.outcome))
        elif args.cmd == "calibration":
            _emit(studio.get_calibration_report())
        elif args.cmd == "list":
            _emit(studio.list_predictions(resolved_only=args.resolved, limit=args.limit))
    return 0


if __name__ == "__main__":
    sys.exit(main())
