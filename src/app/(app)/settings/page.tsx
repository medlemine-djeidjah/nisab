import { SettingsForm, type ProfileValues } from "@/components/settings/settings-form";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createServerClient } from "@/lib/pb/server";

export default async function SettingsPage() {
  const pb = await createServerClient();
  const userId = pb.authStore.record!.id;
  const profile = await pb
    .collection("profiles")
    .getFirstListItem(`user = "${userId}"`)
    .catch(() => null);

  const values: ProfileValues = {
    currency: (profile?.currency as string) || "USD",
    country: (profile?.country as string) || "",
    halalMode: profile ? Boolean(profile.halalMode) : true,
    riskTolerance: (profile?.riskTolerance as string) || "moderate",
    monthlyIncomeEstimate: Number(profile?.monthlyIncomeEstimate ?? 0) || 0,
    dependents: Number(profile?.dependents ?? 0) || 0,
    financialGoalsSummary: (profile?.financialGoalsSummary as string) || "",
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile</CardTitle>
          <CardDescription>
            These details tailor your guidance. Halal mode applies to all AI
            output.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SettingsForm profile={values} />
        </CardContent>
      </Card>
    </div>
  );
}
