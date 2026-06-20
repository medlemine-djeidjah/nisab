"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { generateInvestmentPlan } from "@/lib/ai/plan";
import type { PlanInputs } from "@/lib/ai/plan-types";
import { getOverview } from "@/lib/data/stats";
import { createServerClient } from "@/lib/pb/server";
import type { Goal } from "@/lib/data/types";
import type { Holding } from "@/lib/data/holdings";

export type PlanState = { error: string } | null;

/** AI feature #2 — assemble the user's context, generate a plan, persist it. */
export async function generatePlanAction(
  _prev: PlanState,
): Promise<PlanState> {
  const pb = await createServerClient();
  if (!pb.authStore.isValid || !pb.authStore.record) redirect("/login");
  const userId = pb.authStore.record!.id;

  const [profile, overview, goalRecords, holdingRecords] = await Promise.all([
    pb.collection("profiles").getFirstListItem(`user = "${userId}"`).catch(() => null),
    getOverview(),
    pb.collection("goals").getFullList({ sort: "priority" }).catch(() => []),
    pb.collection("holdings").getFullList().catch(() => []),
  ]);

  if (!profile) return { error: "Complete your profile first." };

  const goals = (goalRecords as unknown as Goal[]).map((g) => ({
    name: g.name,
    targetAmount: g.targetAmount,
    currentAmount: g.currentAmount,
    priority: g.priority,
  }));
  const holdings = (holdingRecords as unknown as Holding[]).map((h) => ({
    assetType: h.assetType,
    name: h.name,
    currentValue: h.currentValue,
  }));

  const inputs: PlanInputs = {
    currency: (profile.currency as string) || "USD",
    country: (profile.country as string) || "",
    halalMode: Boolean(profile.halalMode),
    riskTolerance: (profile.riskTolerance as string) || "moderate",
    monthlySurplus: Math.max(0, overview.monthSurplus),
    dependents: Number(profile.dependents ?? 0) || 0,
    goals,
    holdings,
  };

  let plan;
  try {
    plan = await generateInvestmentPlan(inputs);
  } catch {
    return { error: "Plan generation failed. Check GEMINI_API_KEY and try again." };
  }

  try {
    await pb.collection("investment_plans").create({
      user: userId,
      inputsSnapshot: inputs,
      planJson: plan,
      projectionJson: {},
      halalMode: inputs.halalMode,
    });
  } catch {
    return { error: "Plan generated but could not be saved." };
  }

  revalidatePath("/invest");
  return null;
}
