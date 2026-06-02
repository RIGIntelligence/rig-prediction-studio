"""Prediction Studio.

Creates forecast records that Jake/Pi can route through the RIG mesh. The
studio is deterministic by default so it can run safely in cron and tests; a
caller may inject a model-backed `forecast_fn` when deeper synthesis is needed.
"""
from __future__ import annotations

import json
import re
from typing import Any, Callable, Union

from services.ops import jake_mesh_runtime
from services.studios.base import Studio, StudioError

REQUIRED_OUTPUT_KEYS = {
    "question",
    "horizon",
    "probability",
    "confidence",
    "assumptions",
    "drivers",
    "risks",
    "resolution_criteria",
    "route",
    "local_plan",
    "cloud_overflow",
    "follow_up",
}

ForecastFn = Callable[[dict[str, Any]], Union[dict[str, Any], str]]


def _extract_json_block(text: str) -> dict[str, Any] | None:
    if not text:
        return None
    fenced = re.search(r"```(?:json)?\s*(\{.*?\})\s*```", text, re.DOTALL)
    if fenced:
        text = fenced.group(1)
    start = text.find("{")
    if start < 0:
        return None
    depth = 0
    for i in range(start, len(text)):
        if text[i] == "{":
            depth += 1
        elif text[i] == "}":
            depth -= 1
            if depth == 0:
                try:
                    return json.loads(text[start:i + 1])
                except json.JSONDecodeError:
                    return None
    return None


class PredictionStudio(Studio):
    studio_id = "prediction"

    def __init__(self, forecast_fn: ForecastFn | None = None):
        self.forecast_fn = forecast_fn

    def validate_input(self, payload: dict) -> dict:
        if not isinstance(payload, dict):
            raise StudioError("payload must be a dict")
        question = (payload.get("question") or "").strip()
        horizon = (payload.get("horizon") or "").strip()
        if not question:
            raise StudioError("question is required")
        if not horizon:
            raise StudioError("horizon is required")
        probability = payload.get("probability")
        if probability is not None:
            try:
                probability = float(probability)
            except (TypeError, ValueError) as exc:
                raise StudioError("probability must be a number between 0 and 1") from exc
            if probability < 0 or probability > 1:
                raise StudioError("probability must be between 0 and 1")
        return {
            "question": question,
            "horizon": horizon,
            "context": (payload.get("context") or "").strip(),
            "probability": probability,
        }

    def execute(self, payload: dict) -> dict:
        generated = self._generate_forecast(payload)
        route = jake_mesh_runtime.route_payload(
            f"prediction forecast probability calibration: {payload['question']} {payload.get('context', '')}"
        )
        cloud_overflow = jake_mesh_runtime.needs_cloud(
            " ".join([payload["question"], payload["horizon"], payload.get("context", "")])
        )
        output = {
            "question": payload["question"],
            "horizon": payload["horizon"],
            "probability": float(generated.get("probability", payload.get("probability") or 0.55)),
            "confidence": float(generated.get("confidence", 0.45)),
            "assumptions": list(generated.get("assumptions") or self._default_assumptions(payload)),
            "drivers": list(generated.get("drivers") or ["Evidence quality", "execution capacity", "market timing"]),
            "risks": list(generated.get("risks") or ["Weak evidence", "unmeasured base rate", "execution drift"]),
            "resolution_criteria": generated.get("resolution_criteria") or self._default_resolution(payload),
            "route": route,
            "local_plan": self._local_plan(),
            "cloud_overflow": {
                "required": cloud_overflow,
                "reason": (
                    "Use cloud for live web/current data/long-context synthesis."
                    if cloud_overflow
                    else "Local mesh is enough for the first forecast pass."
                ),
            },
            "follow_up": generated.get("follow_up") or f"Re-score before {payload['horizon']} with outcome evidence.",
        }
        missing = REQUIRED_OUTPUT_KEYS - set(output)
        if missing:
            raise StudioError(f"prediction output missing required fields: {sorted(missing)}")
        return output

    def _generate_forecast(self, payload: dict) -> dict[str, Any]:
        if self.forecast_fn is None:
            return {}
        raw = self.forecast_fn(payload)
        if isinstance(raw, dict):
            return raw
        parsed = _extract_json_block(str(raw))
        if parsed is None:
            raise StudioError("forecast_fn did not return parseable JSON")
        return parsed

    def _default_assumptions(self, payload: dict) -> list[str]:
        assumptions = [
            "The forecast question is measurable by the stated horizon.",
            "RIG can collect enough evidence to update the forecast before resolution.",
        ]
        if payload.get("context"):
            assumptions.append("Provided context is relevant but not independently verified yet.")
        return assumptions

    def _default_resolution(self, payload: dict) -> str:
        return (
            f"Resolve by {payload['horizon']} as true only if the question can be answered "
            "from a durable artifact, metric, signed decision, shipped feature, or source-backed outcome."
        )

    def _local_plan(self) -> list[dict[str, str]]:
        return [
            {"node": "rig-28gb", "role": "calibration owner", "model": "mesh-rig28gb-qwen-coder-14b"},
            {"node": "rig-36gb", "role": "evidence and market signal sweep", "model": "mesh-rig36gb-qwen3-8b"},
            {"node": "rig-96gb", "role": "critique assumptions and UX/report quality", "model": "mesh-rig96gb-hermes3"},
            {"node": "rig-48gb", "role": "Pi/Jake orchestration and artifact writes", "model": "mesh-rig48gb-qwen-coder-cloud"},
        ]


__all__ = ["PredictionStudio", "REQUIRED_OUTPUT_KEYS", "_extract_json_block"]
