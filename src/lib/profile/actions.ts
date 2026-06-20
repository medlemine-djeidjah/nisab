"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ClientResponseError } from "pocketbase";

import { createServerClient } from "@/lib/pb/server";

export type ProfileState = { error: string } | null;
export type SettingsState = { ok: boolean; error?: string } | null;

const RISK = ["conservative", "moderate", "aggressive"] as const;
type Risk = (typeof RISK)[number];

function readProfile(formData: FormData, userId: string) {
  const riskRaw = String(formData.get("riskTolerance") ?? "moderate");
  const riskTolerance: Risk = (RISK as readonly string[]).includes(riskRaw)
    ? (riskRaw as Risk)
    : "moderate";

  return {
    user: userId,
    currency: String(formData.get("currency") ?? "").trim().toUpperCase(),
    country: String(formData.get("country") ?? "").trim(),
    halalMode: formData.get("halalMode") === "on",
    riskTolerance,
    monthlyIncomeEstimate: Number(formData.get("monthlyIncomeEstimate") ?? 0) || 0,
    dependents: Number(formData.get("dependents") ?? 0) || 0,
    financialGoalsSummary: String(formData.get("financialGoalsSummary") ?? "").trim(),
  };
}

async function upsertProfile(
  pb: Awaited<ReturnType<typeof createServerClient>>,
  userId: string,
  data: ReturnType<typeof readProfile>,
) {
  const existing = await pb
    .collection("profiles")
    .getFirstListItem(`user = "${userId}"`)
    .catch(() => null);
  if (existing) {
    await pb.collection("profiles").update(existing.id, data);
  } else {
    await pb.collection("profiles").create(data);
  }
}

function message(err: unknown): string {
  return err instanceof ClientResponseError
    ? err.response?.message || err.message
    : "Could not save your profile.";
}

/** Onboarding: create the profile, then move into the app. */
export async function saveProfileAction(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const pb = await createServerClient();
  if (!pb.authStore.isValid || !pb.authStore.record) redirect("/login");
  const userId = pb.authStore.record!.id;

  const data = readProfile(formData, userId);
  if (!data.currency || !data.country) {
    return { error: "Currency and country are required." };
  }

  try {
    await upsertProfile(pb, userId, data);
  } catch (err) {
    return { error: message(err) };
  }

  redirect("/dashboard");
}

/** Settings: update the profile in place (halal mode flows through all AI). */
export async function updateProfileAction(
  _prev: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const pb = await createServerClient();
  if (!pb.authStore.isValid || !pb.authStore.record) redirect("/login");
  const userId = pb.authStore.record!.id;

  const data = readProfile(formData, userId);
  if (!data.currency || !data.country) {
    return { ok: false, error: "Currency and country are required." };
  }

  try {
    await upsertProfile(pb, userId, data);
  } catch (err) {
    return { ok: false, error: message(err) };
  }

  // AI surfaces read the profile live, so refresh them too.
  revalidatePath("/settings");
  revalidatePath("/invest");
  revalidatePath("/advisor");
  revalidatePath("/dashboard");
  return { ok: true };
}
