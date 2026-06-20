"use server";

import { redirect } from "next/navigation";
import { ClientResponseError } from "pocketbase";

import { createServerClient } from "@/lib/pb/server";

export type ProfileState = { error: string } | null;

const RISK = ["conservative", "moderate", "aggressive"] as const;
type Risk = (typeof RISK)[number];

export async function saveProfileAction(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const pb = await createServerClient();
  if (!pb.authStore.isValid || !pb.authStore.record) {
    redirect("/login");
  }
  const userId = pb.authStore.record!.id;

  const riskRaw = String(formData.get("riskTolerance") ?? "moderate");
  const riskTolerance: Risk = (RISK as readonly string[]).includes(riskRaw)
    ? (riskRaw as Risk)
    : "moderate";

  const data = {
    user: userId,
    currency: String(formData.get("currency") ?? "").trim().toUpperCase(),
    country: String(formData.get("country") ?? "").trim(),
    halalMode: formData.get("halalMode") === "on",
    riskTolerance,
    monthlyIncomeEstimate: Number(formData.get("monthlyIncomeEstimate") ?? 0) || 0,
    dependents: Number(formData.get("dependents") ?? 0) || 0,
    financialGoalsSummary: String(formData.get("financialGoalsSummary") ?? "").trim(),
  };

  if (!data.currency || !data.country) {
    return { error: "Currency and country are required." };
  }

  try {
    // 1:1 profile — update if one already exists for this user, else create.
    const existing = await pb
      .collection("profiles")
      .getFirstListItem(`user = "${userId}"`)
      .catch(() => null);

    if (existing) {
      await pb.collection("profiles").update(existing.id, data);
    } else {
      await pb.collection("profiles").create(data);
    }
  } catch (err) {
    const msg =
      err instanceof ClientResponseError
        ? err.response?.message || err.message
        : "Could not save your profile.";
    return { error: msg };
  }

  redirect("/dashboard");
}
