export interface ProjectionInput {
  /** Starting amount already invested. */
  initial: number;
  monthlyContribution: number;
  years: number;
  /** Expected nominal annual return, as a percentage (e.g. 7 for 7%). */
  annualRatePct: number;
}

export interface ProjectionPoint {
  year: number;
  /** Cumulative out-of-pocket: initial + contributions to date. */
  invested: number;
  /** Projected balance including growth. */
  balance: number;
}

export interface ProjectionResult {
  points: ProjectionPoint[];
  finalBalance: number;
  totalInvested: number;
  totalGrowth: number;
}

/**
 * Deterministic compound-growth projection with monthly contributions and
 * monthly compounding. This is the source of truth for all projected numbers —
 * the LLM only explains, it never computes these.
 */
export function projectGrowth({
  initial,
  monthlyContribution,
  years,
  annualRatePct,
}: ProjectionInput): ProjectionResult {
  const months = Math.max(0, Math.round(years * 12));
  const r = annualRatePct / 100 / 12;

  let balance = initial;
  const points: ProjectionPoint[] = [
    { year: 0, invested: initial, balance: initial },
  ];

  for (let m = 1; m <= months; m++) {
    balance = balance * (1 + r) + monthlyContribution;
    if (m % 12 === 0) {
      points.push({
        year: m / 12,
        invested: initial + monthlyContribution * m,
        balance,
      });
    }
  }

  const totalInvested = initial + monthlyContribution * months;
  return {
    points,
    finalBalance: balance,
    totalInvested,
    totalGrowth: balance - totalInvested,
  };
}
