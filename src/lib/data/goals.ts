import "server-only";

import { createServerClient } from "@/lib/pb/server";
import type { Goal } from "./types";

/** Goals ordered by the responsible sequence (priority ascending). */
export async function listGoals(): Promise<Goal[]> {
  const pb = await createServerClient();
  const records = await pb.collection("goals").getFullList({
    sort: "priority,created",
  });
  return records as unknown as Goal[];
}
