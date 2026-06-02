"use client";

import Link from "next/link";
import { ArrowLeft, Target, TrendingUp } from "lucide-react";
import { calibrationScore } from "@/lib/calculations";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ScatterChart, Scatter, ReferenceLine
} from "recharts";

const calibrationData = [
  { date: '05/01', brier: 0.22 },
  { date: '05/03', brier: 0.18 },
  { date: '05/05', brier: 0.15 },
  { date: '05/07', brier: 0.20 },
  { date: '05/09', brier: 0.12 },
  { date: '05/11', brier: 0.10 },
  { date: '05/13', brier: 0.18 },
];

const scatterData = [
  { predicted: 70, actual: 1 },
  { predicted: 85, actual: 1 },
  { predicted: 60, actual: 0 },
  { predicted: 45, actual: 0 },
  { predicted: 75, actual: 1 },
  { predicted: 90, actual: 1 },
  { predicted: 30, actual: 0 },
  { predicted: 55, actual: 1 },
  { predicted: 80, actual: 0 },
  { predicted: 65, actual: 1 },
];

export default function CalibrationPage() {
  const score = calibrationScore(calibrationData.map(d => d.brier));

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/" className="text-[var(--muted)] hover:text-[var(--fg)]">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-semibold text-[var(--fg)]">Calibration</h1>
          <p className="text-sm text-[var(--muted)] mt-1">Track prediction accuracy over time</p>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Calibration Score', value: `${score}%`, color: '#2ecc71' },
          { label: 'Avg Brier Score', value: '0.16', color: '#f1c40f' },
          { label: 'Total Resolved', value: '10', color: '#3498db' },
          { label: 'Accuracy', value: '80%', color: '#9b59b6' },
        ].map(stat => (
          <div key={stat.label} className="card">
            <div className="text-xs text-[var(--muted)] uppercase tracking-wider mb-2">{stat.label}</div>
            <div className="text-2xl font-bold font-mono" style={{ color: stat.color }}>{stat.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-6">
        {/* Brier score over time */}
        <div className="card">
          <h3 className="text-xs text-[var(--muted)] uppercase tracking-wider mb-4">Brier Score Over Time</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={calibrationData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="date" tick={{ fill: '#8b8b96', fontSize: 10 }} axisLine={false} />
                <YAxis tick={{ fill: '#8b8b96', fontSize: 10 }} axisLine={false} domain={[0, 0.3]} />
                <Tooltip
                  contentStyle={{ background: '#141418', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 6, fontSize: 12 }}
                  labelStyle={{ color: '#8b8b96' }}
                />
                <Line type="monotone" dataKey="brier" stroke="#c8a96e" strokeWidth={2} dot={{ fill: '#c8a96e', r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Calibration curve */}
        <div className="card">
          <h3 className="text-xs text-[var(--muted)] uppercase tracking-wider mb-4">Calibration Curve</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis type="number" dataKey="predicted" name="Predicted" tick={{ fill: '#8b8b96', fontSize: 10 }} axisLine={false} domain={[0, 100]} />
                <YAxis type="number" dataKey="actual" name="Actual" tick={{ fill: '#8b8b96', fontSize: 10 }} axisLine={false} domain={[-0.1, 1.1]} />
                <Tooltip
                  contentStyle={{ background: '#141418', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 6, fontSize: 12 }}
                  labelStyle={{ color: '#8b8b96' }}
                />
                <ReferenceLine x={50} stroke="rgba(255,255,255,0.1)" strokeDasharray="3 3" />
                <ReferenceLine y={0.5} stroke="rgba(255,255,255,0.1)" strokeDasharray="3 3" />
                <Scatter data={scatterData} fill="#c8a96e" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
