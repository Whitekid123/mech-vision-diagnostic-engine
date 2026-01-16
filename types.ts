
export type DiagnosticStatus = 'Critical' | 'Warning' | 'Operational';

export interface FinancialAnalysis {
  part_cost: number;
  labor_hours: number;
  labor_rate_hourly: number;
  replacement_cost: number;
  repair_total: number;
  verdict: 'Repair' | 'Replace';
  savings: number;
}

export interface HealthAssessment {
  score: number; // 0-100
  life_remaining_hours: number;
  maintenance_urgency: 'Low' | 'Medium' | 'High';
  predictive_logs: string[]; // e.g., "Micro-fractures detected on belt surface."
}

export interface DiagnosticResult {
  status: DiagnosticStatus;
  identified_component: string;
  make_model?: string;
  detected_anomalies: { description: string; match: number; type: string }[];
  reasoning: string;
  recommendation: string[];
  financial_analysis?: FinancialAnalysis;
  health_assessment?: HealthAssessment;
  voice_response?: string; // Conversational text for TTS
  timestamp: number;
  snapshot?: string;
  telemetry?: {
    rpm: string;
    temp: string;
    conf: string;
  };
}

export interface MechVisionResponse {
  status: DiagnosticStatus;
  identified_component: string;
  make_model?: string;
  detected_anomalies: { description: string; match: number; type: string }[];
  reasoning: string;
  recommendation: string[];
  financial_analysis?: FinancialAnalysis;
  health_assessment?: HealthAssessment;
  voice_response?: string;
}
