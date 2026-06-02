/**
 * Calculate Brier score for a prediction
 * Brier = (predicted - actual)^2 where actual is 1 (true) or 0 (false)
 * Lower is better. 0 = perfect, 1 = worst.
 */
export function brierScore(predicted: number, actual: boolean): number {
  const actualNum = actual ? 1 : 0;
  const p = predicted / 100;
  return Math.pow(p - actualNum, 2);
}

/**
 * Calculate expected value from scenarios
 * EV = Σ(probability_i × outcome_i)
 */
export function expectedValue(scenarios: { probability: number; outcomeValue: number }[]): number {
  return scenarios.reduce((sum, s) => sum + (s.probability / 100) * s.outcomeValue, 0);
}

/**
 * Calculate calibration score (0-100, higher is better)
 * Based on how close Brier scores are to 0
 */
export function calibrationScore(brierScores: number[]): number {
  if (brierScores.length === 0) return 0;
  const avgBrier = brierScores.reduce((a, b) => a + b, 0) / brierScores.length;
  return Math.max(0, Math.round((1 - avgBrier) * 100));
}

/**
 * Get probability badge class
 */
export function probabilityClass(p: number): string {
  if (p >= 66) return 'probability-high';
  if (p >= 33) return 'probability-medium';
  return 'probability-low';
}

/**
 * Format probability with color
 */
export function formatProbability(p: number): string {
  return `${p}%`;
}

/**
 * Calculate aggregate prediction (weighted average)
 */
export function aggregatePrediction(predictions: { probability: number; weight?: number }[]): number {
  if (predictions.length === 0) return 50;
  const totalWeight = predictions.reduce((sum, p) => sum + (p.weight || 1), 0);
  const weightedSum = predictions.reduce((sum, p) => sum + p.probability * (p.weight || 1), 0);
  return Math.round(weightedSum / totalWeight);
}

/**
 * Generate sample forecasts for demo
 */
export function getSampleForecasts(): Forecast[] {
  return [
    {
      id: '1',
      title: 'MedSpa client will increase monthly revenue by 20% within 90 days',
      description: 'Based on current trajectory and RIG system implementation, the medspa client should see significant revenue increase.',
      category: 'financial',
      probability: 72,
      resolutionCriteria: 'Monthly revenue reaches $X (20% above baseline) within 90 days of system launch',
      resolutionDate: '2026-08-15',
      status: 'active',
      outcome: null,
      createdBy: 'Mike Rodgers',
      createdAt: '2026-05-14',
      updatedAt: '2026-05-14',
    },
    {
      id: '2',
      title: 'Competitor X will launch AI booking feature within 6 months',
      description: 'Market signals suggest competitor is developing AI-powered booking system.',
      category: 'competitive',
      probability: 45,
      resolutionCriteria: 'Competitor X publicly announces or launches AI booking feature',
      resolutionDate: '2026-11-14',
      status: 'active',
      outcome: null,
      createdBy: 'Nova',
      createdAt: '2026-05-10',
      updatedAt: '2026-05-12',
    },
    {
      id: '3',
      title: 'PE firm will close 3+ add-on acquisitions in Q3',
      description: 'Based on pipeline activity and capital deployment patterns.',
      category: 'market',
      probability: 60,
      resolutionCriteria: 'PE firm announces 3 or more add-on acquisitions in Q3 2026',
      resolutionDate: '2026-09-30',
      status: 'active',
      outcome: null,
      createdBy: 'Compass',
      createdAt: '2026-05-08',
      updatedAt: '2026-05-13',
    },
    {
      id: '4',
      title: 'Dental practice will reduce no-show rate below 10%',
      description: 'RIG automated reminder system should drive no-shows below industry average.',
      category: 'operational',
      probability: 85,
      resolutionCriteria: 'No-show rate drops below 10% for 3 consecutive months',
      resolutionDate: '2026-07-01',
      status: 'resolved',
      outcome: true,
      createdBy: 'Atlas',
      createdAt: '2026-04-01',
      updatedAt: '2026-05-01',
    },
    {
      id: '5',
      title: 'Law firm will increase case intake by 30% with RIG system',
      description: 'Marketing automation and intake optimization should drive significant lead increase.',
      category: 'financial',
      probability: 68,
      resolutionCriteria: 'Monthly case intake reaches 30% above baseline',
      resolutionDate: '2026-09-01',
      status: 'active',
      outcome: null,
      createdBy: 'Forge',
      createdAt: '2026-05-05',
      updatedAt: '2026-05-10',
    },
  ];
}

import type { Forecast } from '@/types';
