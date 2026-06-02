"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Trash2, Calculator } from "lucide-react";
import type { Scenario } from "@/types";
import { expectedValue } from "@/lib/calculations";

const sampleScenarios: Scenario[] = [
  { id: '1', forecastId: '1', title: 'Best Case', description: 'RIG system drives above-target results', probability: 25, outcomeValue: 35000, notes: 'Client fully adopts all recommendations' },
  { id: '2', forecastId: '1', title: 'Base Case', description: 'Standard implementation trajectory', probability: 50, outcomeValue: 20000, notes: 'Typical adoption rate based on historical data' },
  { id: '3', forecastId: '1', title: 'Worst Case', description: 'Partial adoption, market headwinds', probability: 25, outcomeValue: 5000, notes: 'Client resistance + competitive pressure' },
];

export default function ScenariosPage() {
  const [scenarios, setScenarios] = useState(sampleScenarios);
  const [title, setTitle] = useState("");
  const [probability, setProbability] = useState(25);
  const [outcomeValue, setOutcomeValue] = useState(10000);

  const totalProb = scenarios.reduce((s, sc) => s + sc.probability, 0);
  const ev = expectedValue(scenarios);

  const addScenario = () => {
    if (!title) return;
    setScenarios([...scenarios, {
      id: String(Date.now()),
      forecastId: 'new',
      title,
      description: '',
      probability,
      outcomeValue,
      notes: '',
    }]);
    setTitle("");
    setProbability(25);
    setOutcomeValue(10000);
  };

  const removeScenario = (id: string) => {
    setScenarios(scenarios.filter(s => s.id !== id));
  };

  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/" className="text-[var(--muted)] hover:text-[var(--fg)]">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-semibold text-[var(--fg)]">Scenario Analysis</h1>
          <p className="text-sm text-[var(--muted)] mt-1">Build probability-weighted decision models</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-4">
          {/* Existing scenarios */}
          <div className="card">
            <h3 className="text-xs text-[var(--muted)] uppercase tracking-wider mb-4">Scenarios</h3>
            <div className="space-y-3">
              {scenarios.map(s => (
                <div key={s.id} className="flex items-center gap-4 bg-[var(--bg)] rounded-lg p-4">
                  <div className="flex-1">
                    <div className="text-sm font-medium">{s.title}</div>
                    <div className="text-xs text-[var(--muted)] mt-1">{s.description}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-mono font-bold" style={{ color: s.probability >= 50 ? '#2ecc71' : s.probability >= 25 ? '#f1c40f' : '#e74c3c' }}>
                      {s.probability}%
                    </div>
                    <div className="text-[10px] text-[var(--muted)]">probability</div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-mono text-[var(--accent)]">${s.outcomeValue.toLocaleString()}</div>
                    <div className="text-[10px] text-[var(--muted)]">outcome</div>
                  </div>
                  <button onClick={() => removeScenario(s.id)} className="text-[var(--muted)] hover:text-[var(--red)]">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            {totalProb !== 100 && (
              <div className="mt-3 text-xs text-[var(--yellow)]">
                ⚠ Probabilities sum to {totalProb}% (should be 100%)
              </div>
            )}
          </div>

          {/* Add scenario */}
          <div className="card">
            <h3 className="text-xs text-[var(--muted)] uppercase tracking-wider mb-4">Add Scenario</h3>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] text-[var(--muted)] uppercase">Title</label>
                <input type="text" className="input mt-1" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g., Best Case" />
              </div>
              <div>
                <label className="text-[10px] text-[var(--muted)] uppercase">Probability %</label>
                <input type="number" className="input mt-1" value={probability} onChange={e => setProbability(Number(e.target.value))} min="0" max="100" />
              </div>
              <div>
                <label className="text-[10px] text-[var(--muted)] uppercase">Outcome ($)</label>
                <input type="number" className="input mt-1" value={outcomeValue} onChange={e => setOutcomeValue(Number(e.target.value))} />
              </div>
            </div>
            <button onClick={addScenario} className="btn btn-secondary mt-3 text-xs">
              <Plus className="w-3 h-3" /> Add Scenario
            </button>
          </div>
        </div>

        {/* EV Calculation */}
        <div className="space-y-4">
          <div className="card">
            <h3 className="text-xs text-[var(--muted)] uppercase tracking-wider mb-4">Expected Value</h3>
            <div className="text-center">
              <Calculator className="w-8 h-8 text-[var(--accent)] mx-auto mb-3" />
              <div className="text-3xl font-bold font-mono text-[var(--fg)]">
                ${ev >= 0 ? '' : '-'}${Math.abs(ev).toLocaleString()}
              </div>
              <div className="text-xs text-[var(--muted)] mt-2">probability-weighted outcome</div>
            </div>
          </div>

          <div className="card">
            <h3 className="text-xs text-[var(--muted)] uppercase tracking-wider mb-3">Breakdown</h3>
            <div className="space-y-2">
              {scenarios.map(s => (
                <div key={s.id} className="flex justify-between text-xs">
                  <span className="text-[var(--muted)]">{s.title}</span>
                  <span className="font-mono">${((s.probability / 100) * s.outcomeValue).toLocaleString()}</span>
                </div>
              ))}
              <div className="border-t border-[var(--border)] pt-2 flex justify-between text-sm font-bold">
                <span>EV</span>
                <span className="font-mono text-[var(--accent)]">${ev.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
