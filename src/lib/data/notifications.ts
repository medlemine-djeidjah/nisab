import "server-only";

import { createServerClient } from "@/lib/pb/server";
import type { AppNotification } from "./types";

/** The current user's unread notifications, newest first. */
export async function listUnreadNotifications(): Promise<AppNotification[]> {
  const pb = await createServerClient();
  const records = await pb
    .collection("notifications")
    .getFullList({ filter: "read = false", sort: "-created" })
    .catch(() => []);
  return records as unknown as AppNotification[];
}
