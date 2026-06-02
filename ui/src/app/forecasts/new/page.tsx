"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save } from "lucide-react";

export default function NewForecastPage() {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("market");
  const [probability, setProbability] = useState(50);
  const [resolutionCriteria, setResolutionCriteria] = useState("");
  const [resolutionDate, setResolutionDate] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // In production, this would save to the database
    alert("Forecast created! In production, this saves to Supabase.");
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/forecasts" className="text-[var(--muted)] hover:text-[var(--fg)]">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <div>
          <h1 className="text-2xl font-semibold text-[var(--fg)]">New Forecast</h1>
          <p className="text-sm text-[var(--muted)] mt-1">Define a new prediction with resolution criteria</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="card">
          <label className="block text-xs text-[var(--muted)] uppercase tracking-wider mb-2">Title</label>
          <input
            type="text"
            className="input"
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g., MedSpa client will increase revenue by 20% within 90 days"
            required
          />
        </div>

        <div className="card">
          <label className="block text-xs text-[var(--muted)] uppercase tracking-wider mb-2">Description</label>
          <textarea
            className="input min-h-[80px]"
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Context, data sources, reasoning..."
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="card">
            <label className="block text-xs text-[var(--muted)] uppercase tracking-wider mb-2">Category</label>
            <select className="input" value={category} onChange={e => setCategory(e.target.value)}>
              <option value="market">Market</option>
              <option value="competitive">Competitive</option>
              <option value="financial">Financial</option>
              <option value="operational">Operational</option>
              <option value="custom">Custom</option>
            </select>
          </div>

          <div className="card">
            <label className="block text-xs text-[var(--muted)] uppercase tracking-wider mb-2">Resolution Date</label>
            <input
              type="date"
              className="input"
              value={resolutionDate}
              onChange={e => setResolutionDate(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="card">
          <label className="block text-xs text-[var(--muted)] uppercase tracking-wider mb-3">
            Probability: <span className="text-[var(--accent)] font-mono text-sm">{probability}%</span>
          </label>
          <input
            type="range"
            min="1"
            max="99"
            value={probability}
            onChange={e => setProbability(Number(e.target.value))}
            className="w-full"
          />
          <div className="flex justify-between text-[10px] text-[var(--muted)] mt-1">
            <span>1% (unlikely)</span>
            <span>50% (coin flip)</span>
            <span>99% (certain)</span>
          </div>
        </div>

        <div className="card">
          <label className="block text-xs text-[var(--muted)] uppercase tracking-wider mb-2">Resolution Criteria</label>
          <textarea
            className="input min-h-[60px]"
            value={resolutionCriteria}
            onChange={e => setResolutionCriteria(e.target.value)}
            placeholder="Specific, measurable criteria for resolving this forecast (e.g., Monthly revenue reaches $50K)"
            required
          />
          <p className="text-[10px] text-[var(--muted)] mt-2">Must be specific, measurable, and time-bound. No ambiguity.</p>
        </div>

        <div className="flex justify-end gap-3">
          <Link href="/forecasts" className="btn btn-secondary">Cancel</Link>
          <button type="submit" className="btn btn-primary">
            <Save className="w-4 h-4" />
            Create Forecast
          </button>
        </div>
      </form>
    </div>
  );
}
