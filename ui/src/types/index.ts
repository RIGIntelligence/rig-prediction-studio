export interface Forecast {
  id: string;
  title: string;
  description: string;
  category: 'market' | 'competitive' | 'financial' | 'operational' | 'custom';
  probability: number;
  resolutionCriteria: string;
  resolutionDate: string;
  status: 'active' | 'resolved' | 'expired';
  outcome: boolean | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Scenario {
  id: string;
  forecastId: string;
  title: string;
  description: string;
  probability: number;
  outcomeValue: number;
  notes: string;
}

export interface Prediction {
  id: string;
  forecastId: string;
  userId: string;
  userName: string;
  probability: number;
  reasoning: string;
  createdAt: string;
  resolvedAt: string | null;
  outcome: boolean | null;
  brierScore: number | null;
}

export interface CalibrationRecord {
  id: string;
  userId: string;
  forecastId: string;
  predicted: number;
  actual: boolean;
  brierScore: number;
  resolvedAt: string;
}

export interface DashboardStats {
  activeForecasts: number;
  resolvedForecasts: number;
  averageBrier: number;
  accuracyRate: number;
  totalPredictions: number;
}
