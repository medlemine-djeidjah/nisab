"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ClientResponseError } from "pocketbase";

import { createServerClient } from "@/lib/pb/server";

export type GoalState = { error: string } | null;

function requireUser(pb: Awaited<ReturnType<typeof createServerClient>>) {
  if (!pb.authStore.isValid || !pb.authStore.record) redirect("/login");
  return pb.authStore.record!.id;
}

export async function createGoalAction(
  _prev: GoalState,
  formData: FormData,
): Promise<GoalState> {
  const pb = await createServerClient();
  const userId = requireUser(pb);

  const name = String(formData.get("name") ?? "").trim();
  const targetAmount = Number(formData.get("targetAmount") ?? 0);
  if (!name) return { error: "Goal name is required." };
  if (!targetAmount || targetAmount <= 0) {
    return { error: "Enter a target amount greater than zero." };
  }

  try {
    await pb.collection("goals").create({
      user: userId,
      name,
      targetAmount,
      currentAmount: Number(formData.get("currentAmount") ?? 0) || 0,
      targetDate: String(formData.get("targetDate") ?? "") || null,
      priority: Number(formData.get("priority") ?? 3) || 3,
    });
  } catch (err) {
    return { error: toMessage(err, "Could not create goal.") };
  }

  revalidatePath("/goals");
  return null;
}

/** Set a goal's saved-so-far amount (contribute / adjust). */
export async function updateGoalProgressAction(formData: FormData): Promise<void> {
  const pb = await createServerClient();
  requireUser(pb);
  const id = String(formData.get("id") ?? "");
  const currentAmount = Number(formData.get("currentAmount") ?? 0) || 0;
  if (id) {
    await pb
      .collection("goals")
      .update(id, { currentAmount })
      .catch(() => null);
  }
  revalidatePath("/goals");
}

export async function deleteGoalAction(formData: FormData): Promise<void> {
  const pb = await createServerClient();
  requireUser(pb);
  const id = String(formData.get("id") ?? "");
  if (id) {
    await pb
      .collection("goals")
      .delete(id)
      .catch(() => null);
  }
  revalidatePath("/goals");
}

/** Seed the responsible default sequence if the user has no goals yet. */
export async function seedStarterGoalsAction(): Promise<void> {
  const pb = await createServerClient();
  const userId = requireUser(pb);

  const existing = await pb
    .collection("goals")
    .getList(1, 1)
    .catch(() => null);
  if (existing && existing.totalItems > 0) {
    revalidatePath("/goals");
    return;
  }

  const starters = [
    { name: "Emergency fund", targetAmount: 0, priority: 1 },
    { name: "Pay off high-interest debt", targetAmount: 0, priority: 2 },
    { name: "Growth investing", targetAmount: 0, priority: 3 },
  ];
  for (const s of starters) {
    await pb
      .collection("goals")
      .create({ user: userId, currentAmount: 0, ...s })
      .catch(() => null);
  }
  revalidatePath("/goals");
}

function toMessage(err: unknown, fallback: string): string {
  if (err instanceof ClientResponseError) {
    return err.response?.message || err.message || fallback;
  }
  return fallback;
}
