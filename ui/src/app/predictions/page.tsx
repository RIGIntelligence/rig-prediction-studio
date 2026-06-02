"use client";

import Link from "next/link";
import { ArrowLeft, Users, TrendingUp } from "lucide-react";
import type { Forecast, Prediction } from "@/types";
import { getSampleForecasts, probabilityClass, aggregatePrediction } from "@/lib/calculations";

const samplePredictions: Prediction[] = [
  { id: '1', forecastId: '1', userId: '1', userName: 'Mike', probability: 75, reasoning: 'Based on historical data from similar medspa clients, 20% increase is achievable with full adoption.', createdAt: '2026-05-14', resolvedAt: null, outcome: null, brierScore: null },
  { id: '2', forecastId: '1', userId: '2', userName: 'Nova', probability: 60, reasoning: 'Market conditions are favorable but client adoption is uncertain.', createdAt: '2026-05-14', resolvedAt: null, outcome: null, brierScore: null },
  { id: '3', forecastId: '1', userId: '3', userName: 'Atlas', probability: 80, reasoning: 'The RIG system has a strong track record. Conservative estimate still above 20%.', createdAt: '2026-05-14', resolvedAt: null, outcome: null, brierScore: null },
];

export default function PredictionsPage() {
  const forecasts = getSampleForecasts().filter(f => f.status === 'active');
  const predictions = samplePredictions;

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/" className="text-[var(--muted)] hover:text-[var(--fg)]">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-semibold text-[var(--fg)]">Prediction Market</h1>
          <p className="text-sm text-[var(--muted)] mt-1">Team predictions aggregated into consensus forecasts</p>
        </div>
      </div>

      <div className="space-y-6">
        {forecasts.map(forecast => {
          const forecastPredictions = predictions.filter(p => p.forecastId === forecast.id);
          const consensus = forecastPredictions.length > 0
            ? aggregatePrediction(forecastPredictions)
            : forecast.probability;

          return (
            <div key={forecast.id} className="card">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-sm font-medium text-[var(--fg)]">{forecast.title}</h3>
                  <p className="text-xs text-[var(--muted)] mt-1">{forecast.category} · {forecast.resolutionDate}</p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="text-[10px] text-[var(--muted)] uppercase">Consensus</div>
                    <span className={`probability-badge ${probabilityClass(consensus)}`}>{consensus}%</span>
                  </div>
                </div>
              </div>

              {forecastPredictions.length > 0 ? (
                <div className="space-y-2">
                  {forecastPredictions.map(p => (
                    <div key={p.id} className="flex items-center gap-3 bg-[var(--bg)] rounded-lg p-3">
                      <div className="w-8 h-8 rounded-full bg-[var(--accent-soft)] flex items-center justify-center text-xs font-bold text-[var(--accent)]">
                        {p.userName.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <div className="text-xs font-medium">{p.userName}</div>
                        <div className="text-[10px] text-[var(--muted)] mt-0.5">{p.reasoning}</div>
                      </div>
                      <span className={`probability-badge ${probabilityClass(p.probability)} text-xs`}>
                        {p.probability}%
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-[var(--muted)]">
                  <Users className="w-6 h-6 mx-auto mb-2 opacity-40" />
                  <p className="text-xs">No predictions yet. Be the first to weigh in.</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
