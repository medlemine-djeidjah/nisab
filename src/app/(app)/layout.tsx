import { redirect } from "next/navigation";

import { AppNav } from "@/components/app-nav";
import { createServerClient } from "@/lib/pb/server";

/**
 * Shell for authenticated app pages: enforces auth + a completed profile, then
 * renders the shared nav. The proxy already redirects unauthenticated requests;
 * this is the server-side backstop and the onboarding gate.
 */
export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pb = await createServerClient();
  if (!pb.authStore.isValid || !pb.authStore.record) {
    redirect("/login");
  }
  const user = pb.authStore.record!;

  const profile = await pb
    .collection("profiles")
    .getFirstListItem(`user = "${user.id}"`)
    .catch(() => null);
  if (!profile) {
    redirect("/onboarding");
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <AppNav email={user.email as string} />
      <div className="mx-auto w-full max-w-4xl flex-1 p-4 sm:p-6">{children}</div>
      <footer className="border-t">
        <p className="mx-auto w-full max-w-4xl px-4 py-4 text-center text-xs text-muted-foreground">
          Nisab provides educational information only — not licensed financial
          advice. It never guarantees returns; capital is at risk. Consult a
          licensed professional for personalized advice.
        </p>
      </footer>
    </div>
  );
}
