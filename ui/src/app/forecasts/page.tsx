"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import type { Forecast } from "@/types";
import { getSampleForecasts, probabilityClass } from "@/lib/calculations";
import StatusBadge from "@/components/ui/StatusBadge";

function ForecastCard({ forecast }: { forecast: Forecast }) {
  return (
    <Link href={`/forecasts/${forecast.id}`} className="card block hover:border-[var(--accent)] transition-colors">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <h3 className="text-sm font-medium text-[var(--fg)] mb-1">{forecast.title}</h3>
          <p className="text-xs text-[var(--muted)]">{forecast.description}</p>
        </div>
        <span className={`probability-badge ${probabilityClass(forecast.probability)} ml-4`}>
          {forecast.probability}%
        </span>
      </div>
      <div className="flex items-center gap-4 mt-4">
        <StatusBadge status={forecast.status} />
        <span className="text-[10px] text-[var(--muted)] uppercase">{forecast.category}</span>
        <span className="text-[10px] text-[var(--muted)]">·</span>
        <span className="text-[10px] text-[var(--muted)]">{forecast.createdBy}</span>
        <span className="text-[10px] text-[var(--muted)] ml-auto font-mono">{forecast.resolutionDate}</span>
      </div>
    </Link>
  );
}

export default function ForecastsPage() {
  const [filter, setFilter] = useState<'all' | 'active' | 'resolved' | 'expired'>('all');
  const forecasts = getSampleForecasts();
  const filtered = filter === 'all' ? forecasts : forecasts.filter(f => f.status === filter);

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Link href="/" className="text-[var(--muted)] hover:text-[var(--fg)]">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-semibold text-[var(--fg)]">Forecasts</h1>
            <p className="text-sm text-[var(--muted)] mt-1">{forecasts.length} total · {forecasts.filter(f => f.status === 'active').length} active</p>
          </div>
        </div>
        <Link href="/forecasts/new" className="btn btn-primary">
          <Plus className="w-4 h-4" />
          New Forecast
        </Link>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6">
        {(['all', 'active', 'resolved', 'expired'] as const).map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              filter === f
                ? 'bg-[var(--accent)] text-[var(--bg)]'
                : 'bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--fg)] border border-[var(--border)]'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* List */}
      <div className="space-y-3">
        {filtered.map(f => <ForecastCard key={f.id} forecast={f} />)}
        {filtered.length === 0 && (
          <div className="text-center py-16 text-[var(--muted)]">
            <p className="text-sm">No {filter === 'all' ? '' : filter} forecasts</p>
          </div>
        )}
      </div>
    </div>
  );
}
