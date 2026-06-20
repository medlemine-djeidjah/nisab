/** Structured shape returned by the investment-plan generator. */

export interface AllocationItem {
  vehicle: string;
  assetType: string;
  targetPercent: number;
  rationale: string;
  halalCompliant: boolean;
}

export interface PlanStep {
  step: number;
  title: string;
  rationale: string;
}

export interface InvestmentPlan {
  summary: string;
  orderOfOperations: PlanStep[];
  allocation: AllocationItem[];
  riskWarnings: string[];
  disclaimer: string;
}

export interface PlanInputs {
  currency: string;
  country: string;
  halalMode: boolean;
  riskTolerance: string;
  monthlySurplus: number;
  dependents: number;
  goals: { name: string; targetAmount: number; currentAmount: number; priority: number }[];
  holdings: { assetType: string; name: string; currentValue: number }[];
}
