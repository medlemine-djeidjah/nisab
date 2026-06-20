"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ClientResponseError } from "pocketbase";

import { ASSET_TYPES, type AssetType } from "@/lib/finance/categories";
import { createServerClient } from "@/lib/pb/server";

export type HoldingState = { error: string } | null;

function requireUser(pb: Awaited<ReturnType<typeof createServerClient>>) {
  if (!pb.authStore.isValid || !pb.authStore.record) redirect("/login");
  return pb.authStore.record!.id;
}

export async function createHoldingAction(
  _prev: HoldingState,
  formData: FormData,
): Promise<HoldingState> {
  const pb = await createServerClient();
  const userId = requireUser(pb);

  const name = String(formData.get("name") ?? "").trim();
  const assetTypeRaw = String(formData.get("assetType") ?? "");
  const assetType: AssetType | "" = (ASSET_TYPES as readonly string[]).includes(
    assetTypeRaw,
  )
    ? (assetTypeRaw as AssetType)
    : "";

  if (!name) return { error: "Name is required." };
  if (!assetType) return { error: "Pick an asset type." };

  try {
    await pb.collection("holdings").create({
      user: userId,
      assetType,
      name,
      amountInvested: Number(formData.get("amountInvested") ?? 0) || 0,
      currentValue: Number(formData.get("currentValue") ?? 0) || 0,
      notes: String(formData.get("notes") ?? "").trim(),
    });
  } catch (err) {
    const msg =
      err instanceof ClientResponseError
        ? err.response?.message || err.message
        : "Could not save holding.";
    return { error: msg };
  }

  revalidatePath("/invest");
  return null;
}

export async function deleteHoldingAction(formData: FormData): Promise<void> {
  const pb = await createServerClient();
  requireUser(pb);
  const id = String(formData.get("id") ?? "");
  if (id) {
    await pb
      .collection("holdings")
      .delete(id)
      .catch(() => null);
  }
  revalidatePath("/invest");
}
