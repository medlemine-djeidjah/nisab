"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { createServerClient } from "@/lib/pb/server";

function requireAuth(pb: Awaited<ReturnType<typeof createServerClient>>) {
  if (!pb.authStore.isValid || !pb.authStore.record) redirect("/login");
}

export async function markNotificationReadAction(formData: FormData): Promise<void> {
  const pb = await createServerClient();
  requireAuth(pb);
  const id = String(formData.get("id") ?? "");
  if (id) {
    await pb
      .collection("notifications")
      .update(id, { read: true })
      .catch(() => null);
  }
  revalidatePath("/dashboard");
}
