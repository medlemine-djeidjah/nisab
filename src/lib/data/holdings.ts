import "server-only";

import { createServerClient } from "@/lib/pb/server";

export interface Holding {
  id: string;
  assetType: string;
  name: string;
  amountInvested: number;
  currentValue: number;
  notes: string;
  created: string;
  updated: string;
}

export interface DiversificationSlice {
  assetType: string;
  value: number;
}

export async function listHoldings(): Promise<Holding[]> {
  const pb = await createServerClient();
  const records = await pb.collection("holdings").getFullList({ sort: "-currentValue" });
  return records as unknown as Holding[];
}

/** Portfolio value grouped by asset type (for the diversification chart). */
export function diversification(holdings: Holding[]): DiversificationSlice[] {
  const byType = new Map<string, number>();
  for (const h of holdings) {
    byType.set(h.assetType, (byType.get(h.assetType) ?? 0) + h.currentValue);
  }
  return [...byType.entries()]
    .map(([assetType, value]) => ({ assetType, value }))
    .sort((a, b) => b.value - a.value);
}
