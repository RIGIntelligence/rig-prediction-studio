"use client";

import { useMemo } from "react";
import Link from "next/link";
import { TrendingUp, Target, BarChart3, Plus, ArrowRight, GitBranch } from "lucide-react";
import { motion } from "framer-motion";
import { getSampleForecasts, probabilityClass } from "@/lib/calculations";
import type { Forecast } from "@/types";
import StatusBadge from "@/components/ui/StatusBadge";

function StatCard({ icon: Icon, label, value, sub, color }: { icon: typeof TrendingUp; label: string; value: string; sub?: string; color: string }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-[var(--muted)] uppercase tracking-wider font-medium">{label}</span>
        <Icon className="w-4 h-4" style={{ color }} />
      </div>
      <div className="text-2xl font-bold font-mono text-[var(--fg)]">{value}</div>
      {sub && <div className="text-xs text-[var(--muted)] mt-1">{sub}</div>}
    </motion.div>
  );
}

function ForecastRow({ forecast }: { forecast: Forecast }) {
  return (
    <Link href={`/forecasts/${forecast.id}`}>
      <tr>
        <td>
          <div className="font-medium text-sm">{forecast.title.length > 60 ? forecast.title.slice(0, 60) + '...' : forecast.title}</div>
          <div className="text-xs text-[var(--muted)] mt-1">{forecast.category} · {forecast.createdBy}</div>
        </td>
        <td><span className={`probability-badge ${probabilityClass(forecast.probability)}`}>{forecast.probability}%</span></td>
        <td><StatusBadge status={forecast.status} /></td>
        <td className="text-[var(--muted)] text-xs font-mono">{forecast.resolutionDate}</td>
        <td><ArrowRight className="w-4 h-4 text-[var(--muted)]" /></td>
      </tr>
    </Link>
  );
}

export default function DashboardPage() {
  const forecasts = useMemo(() => getSampleForecasts(), []);
  const active = forecasts.filter(f => f.status === 'active');
  const resolved = forecasts.filter(f => f.status === 'resolved');
  const avgProbability = active.length > 0 ? Math.round(active.reduce((s, f) => s + f.probability, 0) / active.length) : 0;

  return (
    <div className="max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-[var(--fg)]">Prediction Studio</h1>
          <p className="text-sm text-[var(--muted)] mt-1">Forecast, analyze, and track predictions</p>
        </div>
        <Link href="/forecasts/new" className="btn btn-primary">
          <Plus className="w-4 h-4" />
          New Forecast
        </Link>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-8">
        <StatCard icon={TrendingUp} label="Active Forecasts" value={String(active.length)} sub="pending resolution" color="#2ecc71" />
        <StatCard icon={Target} label="Avg Confidence" value={`${avgProbability}%`} sub="across active" color="#f1c40f" />
        <StatCard icon={BarChart3} label="Resolved" value={String(resolved.length)} sub={`of ${forecasts.length} total`} color="#3498db" />
        <StatCard icon={BarChart3} label="Calibration" value="82%" sub="Brier score: 0.18" color="#9b59b6" />
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--muted)]">Active Forecasts</h2>
            <Link href="/forecasts" className="text-xs text-[var(--accent)] hover:underline">View all →</Link>
          </div>
          {active.length === 0 ? (
            <div className="text-center py-12 text-[var(--muted)]">
              <Target className="w-8 h-8 mx-auto mb-3 opacity-40" />
              <p className="text-sm">No active forecasts</p>
              <Link href="/forecasts/new" className="text-xs text-[var(--accent)] mt-2 inline-block">Create your first →</Link>
            </div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Forecast</th>
                  <th>Probability</th>
                  <th>Status</th>
                  <th>Resolution</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {active.map(f => <ForecastRow key={f.id} forecast={f} />)}
              </tbody>
            </table>
          )}
        </div>

        <div className="space-y-4">
          <div className="card">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--muted)] mb-4">Confidence Distribution</h3>
            <div className="space-y-3">
              {[
                { label: 'High (66-99%)', count: active.filter(f => f.probability >= 66).length, color: '#2ecc71' },
                { label: 'Medium (33-65%)', count: active.filter(f => f.probability >= 33 && f.probability < 66).length, color: '#f1c40f' },
                { label: 'Low (1-32%)', count: active.filter(f => f.probability < 33).length, color: '#e74c3c' },
              ].map(bin => (
                <div key={bin.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-[var(--muted)]">{bin.label}</span>
                    <span className="font-mono" style={{ color: bin.color }}>{bin.count}</span>
                  </div>
                  <div className="h-2 bg-[var(--bg)] rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${active.length > 0 ? (bin.count / active.length) * 100 : 0}%` }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: bin.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--muted)] mb-4">Quick Actions</h3>
            <div className="space-y-2">
              <Link href="/forecasts/new" className="block w-full btn btn-secondary text-xs justify-center">
                <TrendingUp className="w-3 h-3" /> New Forecast
              </Link>
              <Link href="/scenarios" className="block w-full btn btn-secondary text-xs justify-center">
                <GitBranch className="w-3 h-3" /> Run Scenario Analysis
              </Link>
              <Link href="/calibration" className="block w-full btn btn-secondary text-xs justify-center">
                <Target className="w-3 h-3" /> View Calibration
              </Link>
            </div>
          </div>

          <div className="card">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-[var(--muted)] mb-4">Recently Resolved</h3>
            {resolved.length === 0 ? (
              <p className="text-xs text-[var(--muted)]">No resolved forecasts yet</p>
            ) : (
              <div className="space-y-3">
                {resolved.map(f => (
                  <div key={f.id} className="flex items-start gap-3">
                    <div className={`w-2 h-2 rounded-full mt-1.5 ${f.outcome ? 'bg-[var(--green)]' : 'bg-[var(--red)]'}`} />
                    <div>
                      <div className="text-xs text-[var(--fg)]">{f.title.length > 50 ? f.title.slice(0, 50) + '...' : f.title}</div>
                      <div className="text-[10px] text-[var(--muted)] mt-0.5">
                        Predicted {f.probability}% · {f.outcome ? 'Correct' : 'Incorrect'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
