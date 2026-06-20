import { BudgetForm } from "@/components/budgets/budget-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { deleteBudgetAction } from "@/lib/budgets/actions";
import { getBudgetStatuses } from "@/lib/data/budgets";
import { label } from "@/lib/finance/categories";
import { formatMoney } from "@/lib/finance/format";
import { createServerClient } from "@/lib/pb/server";

export default async function BudgetsPage() {
  const pb = await createServerClient();
  const userId = pb.authStore.record!.id;
  const profile = await pb
    .collection("profiles")
    .getFirstListItem(`user = "${userId}"`)
    .catch(() => null);
  const currency = (profile?.currency as string) || "USD";
  const income = Number(profile?.monthlyIncomeEstimate ?? 0) || 0;

  const budgets = await getBudgetStatuses();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold tracking-tight">Budgets</h1>

      {income > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">50 / 30 / 20 guideline</CardTitle>
            <CardDescription>
              A simple starting split of your {formatMoney(income, currency)}{" "}
              monthly income.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-3 gap-4 text-sm">
            <Guide label="Needs (50%)" value={formatMoney(income * 0.5, currency)} />
            <Guide label="Wants (30%)" value={formatMoney(income * 0.3, currency)} />
            <Guide
              label="Savings (20%)"
              value={formatMoney(income * 0.2, currency)}
            />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Set a category budget</CardTitle>
          <CardDescription>One monthly limit per expense category.</CardDescription>
        </CardHeader>
        <CardContent>
          <BudgetForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">This month</CardTitle>
          <CardDescription>Spending against your limits.</CardDescription>
        </CardHeader>
        <CardContent>
          {budgets.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No budgets set yet.
            </p>
          ) : (
            <ul className="space-y-4">
              {budgets.map((b) => (
                <li key={b.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{label(b.category)}</span>
                    <span className="flex items-center gap-3">
                      <span
                        className={
                          b.over
                            ? "tabular-nums text-red-600"
                            : "tabular-nums text-muted-foreground"
                        }
                      >
                        {formatMoney(b.spent, currency)} /{" "}
                        {formatMoney(b.monthlyLimit, currency)}
                      </span>
                      <form action={deleteBudgetAction}>
                        <input type="hidden" name="id" value={b.id} />
                        <Button type="submit" variant="ghost" size="sm">
                          Delete
                        </Button>
                      </form>
                    </span>
                  </div>
                  <Progress
                    value={b.ratio * 100}
                    indicatorClassName={
                      b.over
                        ? "bg-red-600"
                        : b.ratio > 0.8
                          ? "bg-amber-500"
                          : "bg-emerald-600"
                    }
                  />
                  {b.over && (
                    <p className="text-xs text-red-600">
                      Over by {formatMoney(b.spent - b.monthlyLimit, currency)}.
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Guide({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-muted-foreground">{label}</p>
      <p className="text-lg font-semibold">{value}</p>
    </div>
  );
}
