import "server-only";

import { createServerClient } from "@/lib/pb/server";
import type { InvestmentPlan } from "@/lib/ai/plan-types";

export interface StoredPlan {
  id: string;
  planJson: InvestmentPlan;
  halalMode: boolean;
  created: string;
}

/** The user's most recent investment plan, or null. */
export async function getLatestPlan(): Promise<StoredPlan | null> {
  const pb = await createServerClient();
  const record = await pb
    .collection("investment_plans")
    .getFirstListItem("", { sort: "-created" })
    .catch(() => null);
  if (!record) return null;
  return {
    id: record.id,
    planJson: record.planJson as InvestmentPlan,
    halalMode: Boolean(record.halalMode),
    created: record.created as string,
  };
}
