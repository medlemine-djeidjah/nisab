import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { logoutAction } from "@/lib/auth/actions";
import { createServerClient } from "@/lib/pb/server";

export default async function DashboardPage() {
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
    <main className="mx-auto w-full max-w-3xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">{user.email}</p>
        </div>
        <form action={logoutAction}>
          <Button type="submit" variant="outline" size="sm">
            Log out
          </Button>
        </form>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Your profile</CardTitle>
          <CardDescription>The basis for your tailored guidance.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <Detail label="Currency" value={profile.currency} />
          <Detail label="Country" value={profile.country} />
          <Detail label="Risk tolerance" value={profile.riskTolerance} />
          <Detail
            label="Halal mode"
            value={profile.halalMode ? "On" : "Off"}
          />
          <Detail
            label="Monthly income (est.)"
            value={`${profile.monthlyIncomeEstimate}`}
          />
          <Detail label="Dependents" value={`${profile.dependents}`} />
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        Nisab provides educational information, not licensed financial advice.
        Do your own research or consult a licensed professional before making
        decisions.
      </p>
    </main>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value || "—"}</dd>
    </div>
  );
}
