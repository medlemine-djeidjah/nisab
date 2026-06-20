import { DiversificationChart } from "@/components/invest/diversification-chart";
import { HoldingForm } from "@/components/invest/holding-form";
import { PlanGenerator } from "@/components/invest/plan-generator";
import { ProjectionCalculator } from "@/components/invest/projection-calculator";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { diversification, listHoldings } from "@/lib/data/holdings";
import { getLatestPlan } from "@/lib/data/plans";
import { getOverview } from "@/lib/data/stats";
import { label } from "@/lib/finance/categories";
import { formatMoney } from "@/lib/finance/format";
import { deleteHoldingAction } from "@/lib/holdings/actions";
import { createServerClient } from "@/lib/pb/server";

export default async function InvestPage() {
  const pb = await createServerClient();
  const userId = pb.authStore.record!.id;
  const profile = await pb
    .collection("profiles")
    .getFirstListItem(`user = "${userId}"`)
    .catch(() => null);
  const currency = (profile?.currency as string) || "USD";

  const [plan, overview, holdings] = await Promise.all([
    getLatestPlan(),
    getOverview(),
    listHoldings(),
  ]);

  const portfolioValue = holdings.reduce((s, h) => s + h.currentValue, 0);
  const slices = diversification(holdings);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Investing</h1>
        <p className="text-sm text-muted-foreground">
          Educational guidance, not licensed financial advice.
        </p>
      </div>

      {/* --- AI investment plan --- */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="text-base">Your investment plan</CardTitle>
            <CardDescription>
              {plan
                ? `Generated ${plan.created.slice(0, 10)} · halal mode ${plan.halalMode ? "on" : "off"}`
                : "Generate a halal-aware, hybrid allocation from your profile, surplus and goals."}
            </CardDescription>
          </div>
          <PlanGenerator hasPlan={!!plan} />
        </CardHeader>
        {plan && (
          <CardContent className="space-y-5">
            <p className="text-sm">{plan.planJson.summary}</p>

            {plan.planJson.orderOfOperations?.length > 0 && (
              <div>
                <h3 className="mb-2 text-sm font-medium">Order of operations</h3>
                <ol className="space-y-2">
                  {plan.planJson.orderOfOperations.map((s) => (
                    <li key={s.step} className="text-sm">
                      <span className="font-medium">
                        {s.step}. {s.title}
                      </span>
                      <p className="text-muted-foreground">{s.rationale}</p>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {plan.planJson.allocation?.length > 0 && (
              <div>
                <h3 className="mb-2 text-sm font-medium">Recommended allocation</h3>
                <ul className="space-y-3">
                  {plan.planJson.allocation.map((a, i) => (
                    <li key={i} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">
                          {a.vehicle}{" "}
                          <span className="text-muted-foreground">
                            ({label(a.assetType)})
                          </span>
                          {a.halalCompliant && (
                            <span className="ml-2 rounded bg-emerald-500/10 px-1.5 py-0.5 text-xs text-emerald-700">
                              halal
                            </span>
                          )}
                        </span>
                        <span className="tabular-nums">{a.targetPercent}%</span>
                      </div>
                      <Progress value={a.targetPercent} />
                      <p className="text-xs text-muted-foreground">{a.rationale}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {plan.planJson.riskWarnings?.length > 0 && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/5 p-3">
                <h3 className="mb-1 text-sm font-medium">Risk warnings</h3>
                <ul className="list-inside list-disc text-sm text-muted-foreground">
                  {plan.planJson.riskWarnings.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            )}

            {plan.planJson.disclaimer && (
              <p className="text-xs text-muted-foreground">{plan.planJson.disclaimer}</p>
            )}
          </CardContent>
        )}
      </Card>

      {/* --- Projection calculator --- */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Growth projection</CardTitle>
          <CardDescription>
            Deterministic compound-growth math — adjust the sliders.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ProjectionCalculator
            currency={currency}
            initial={portfolioValue}
            defaultMonthly={Math.max(0, overview.monthSurplus)}
          />
        </CardContent>
      </Card>

      {/* --- Holdings --- */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Holdings</CardTitle>
          <CardDescription>
            Log what you&apos;ve actually invested ({formatMoney(portfolioValue, currency)}{" "}
            total).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <HoldingForm />

          {holdings.length > 0 && (
            <>
              {slices.length > 1 && <DiversificationChart data={slices} currency={currency} />}
              <ul className="divide-y">
                {holdings.map((h) => (
                  <li key={h.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="font-medium">{h.name}</p>
                      <p className="text-xs text-muted-foreground">{label(h.assetType)}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-semibold tabular-nums">
                        {formatMoney(h.currentValue, currency)}
                      </span>
                      <form action={deleteHoldingAction}>
                        <input type="hidden" name="id" value={h.id} />
                        <Button type="submit" variant="ghost" size="sm">
                          Delete
                        </Button>
                      </form>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
