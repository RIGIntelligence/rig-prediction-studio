"use client";

import Link from "next/link";
import { ArrowLeft, TrendingUp, Calendar, User, Target } from "lucide-react";
import { getSampleForecasts, probabilityClass } from "@/lib/calculations";
import StatusBadge from "@/components/ui/StatusBadge";
import ProbabilityGauge from "@/components/charts/ProbabilityGauge";

export default function ForecastDetailPage({ params }: { params: { id: string } }) {
  const forecasts = getSampleForecasts();
  const forecast = forecasts.find(f => f.id === params.id);

  if (!forecast) {
    return (
      <div className="max-w-3xl mx-auto text-center py-16">
        <p className="text-[var(--muted)]">Forecast not found</p>
        <Link href="/forecasts" className="text-[var(--accent)] text-sm mt-2 inline-block">← Back to forecasts</Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/forecasts" className="text-[var(--muted)] hover:text-[var(--fg)]">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-xl font-semibold text-[var(--fg)]">{forecast.title}</h1>
            <StatusBadge status={forecast.status} />
          </div>
          <div className="flex items-center gap-4 text-xs text-[var(--muted)]">
            <span className="flex items-center gap-1"><User className="w-3 h-3" />{forecast.createdBy}</span>
            <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />{forecast.resolutionDate}</span>
            <span className="uppercase">{forecast.category}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-4">
          <div className="card">
            <h3 className="text-xs text-[var(--muted)] uppercase tracking-wider mb-3">Description</h3>
            <p className="text-sm text-[var(--fg)]">{forecast.description}</p>
          </div>

          <div className="card">
            <h3 className="text-xs text-[var(--muted)] uppercase tracking-wider mb-3">Resolution Criteria</h3>
            <div className="flex items-start gap-2">
              <Target className="w-4 h-4 text-[var(--accent)] mt-0.5 shrink-0" />
              <p className="text-sm text-[var(--fg)]">{forecast.resolutionCriteria}</p>
            </div>
          </div>

          <div className="card">
            <h3 className="text-xs text-[var(--muted)] uppercase tracking-wider mb-3">Scenario Analysis</h3>
            <div className="grid grid-cols-3 gap-3">
              {[
                { label: 'Best Case', prob: Math.min(forecast.probability + 20, 99), color: '#2ecc71', desc: 'Favorable conditions' },
                { label: 'Base Case', prob: forecast.probability, color: '#f1c40f', desc: 'Most likely outcome' },
                { label: 'Worst Case', prob: Math.max(forecast.probability - 20, 1), color: '#e74c3c', desc: 'Unfavorable conditions' },
              ].map(s => (
                <div key={s.label} className="bg-[var(--bg)] rounded-lg p-3 text-center">
                  <div className="text-[10px] text-[var(--muted)] uppercase mb-2">{s.label}</div>
                  <div className="text-lg font-bold font-mono" style={{ color: s.color }}>{s.prob}%</div>
                  <div className="text-[10px] text-[var(--muted)] mt-1">{s.desc}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card flex flex-col items-center">
            <h3 className="text-xs text-[var(--muted)] uppercase tracking-wider mb-4">Confidence</h3>
            <ProbabilityGauge value={forecast.probability} size={140} />
          </div>

          <div className="card">
            <h3 className="text-xs text-[var(--muted)] uppercase tracking-wider mb-3">Details</h3>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Created</span>
                <span className="font-mono">{forecast.createdAt}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Resolution</span>
                <span className="font-mono">{forecast.resolutionDate}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--muted)]">Status</span>
                <StatusBadge status={forecast.status} />
              </div>
            </div>
          </div>

          {forecast.status === 'active' && (
            <button className="btn btn-primary w-full justify-center">
              Resolve Forecast
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
