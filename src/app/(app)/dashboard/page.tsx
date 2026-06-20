import Link from "next/link";

import { CashFlowChart, CategoryChart } from "@/components/charts/overview-charts";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { listUnreadNotifications } from "@/lib/data/notifications";
import { getOverview } from "@/lib/data/stats";
import { formatMoney } from "@/lib/finance/format";
import { markNotificationReadAction } from "@/lib/notifications/actions";
import { createServerClient } from "@/lib/pb/server";

export default async function DashboardPage() {
  const pb = await createServerClient();
  const userId = pb.authStore.record!.id;
  const profile = await pb
    .collection("profiles")
    .getFirstListItem(`user = "${userId}"`)
    .catch(() => null);
  const currency = (profile?.currency as string) || "USD";

  const [o, notifications] = await Promise.all([
    getOverview(),
    listUnreadNotifications(),
  ]);
  const hasData = o.totalIncome > 0 || o.totalExpense > 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">This month at a glance.</p>
      </div>

      {notifications.length > 0 && (
        <div className="space-y-2">
          {notifications.map((n) => (
            <Card key={n.id} className="border-amber-500/40 bg-amber-500/5">
              <CardContent className="flex items-start justify-between gap-4 pt-6 text-sm">
                <div>
                  <p className="font-medium">{n.title}</p>
                  {n.message && (
                    <p className="text-muted-foreground">{n.message}</p>
                  )}
                </div>
                <form action={markNotificationReadAction}>
                  <input type="hidden" name="id" value={n.id} />
                  <Button type="submit" variant="ghost" size="sm">
                    Dismiss
                  </Button>
                </form>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat title="Income" value={formatMoney(o.monthIncome, currency)} tone="up" />
        <Stat title="Expenses" value={formatMoney(o.monthExpense, currency)} tone="down" />
        <Stat
          title="Surplus"
          value={formatMoney(o.monthSurplus, currency)}
          tone={o.monthSurplus >= 0 ? "up" : "down"}
        />
      </div>

      {o.monthSurplus > 0 && (
        <Card className="border-emerald-500/40 bg-emerald-500/5">
          <CardContent className="pt-6 text-sm">
            You have a surplus of{" "}
            <span className="font-semibold">
              {formatMoney(o.monthSurplus, currency)}
            </span>{" "}
            this month. You could redirect roughly this much toward responsible,
            long-term investing. The investing engine arrives in a later phase.
          </CardContent>
        </Card>
      )}

      {o.uncategorizedCount > 0 && (
        <Card>
          <CardContent className="flex items-center justify-between pt-6 text-sm">
            <span>
              {o.uncategorizedCount} uncategorized expense
              {o.uncategorizedCount === 1 ? "" : "s"}.
            </span>
            <Link
              href="/transactions"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Categorize with AI →
            </Link>
          </CardContent>
        </Card>
      )}

      {hasData ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Cash flow (6 months)</CardTitle>
              <CardDescription>Income vs. expenses</CardDescription>
            </CardHeader>
            <CardContent>
              <CashFlowChart data={o.monthly} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Spending by category</CardTitle>
              <CardDescription>This month&apos;s expenses</CardDescription>
            </CardHeader>
            <CardContent>
              {o.expenseByCategory.length > 0 ? (
                <CategoryChart data={o.expenseByCategory} />
              ) : (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  No expenses categorized this month yet.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No transactions yet.{" "}
            <Link
              href="/transactions"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Add your first one
            </Link>{" "}
            to see your cash flow.
          </CardContent>
        </Card>
      )}

      <p className="text-xs text-muted-foreground">
        Nisab provides educational information, not licensed financial advice.
      </p>
    </div>
  );
}

function Stat({
  title,
  value,
  tone,
}: {
  title: string;
  value: string;
  tone: "up" | "down";
}) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardDescription>{title}</CardDescription>
        <CardTitle
          className={
            tone === "up" ? "text-2xl text-emerald-600" : "text-2xl text-red-600"
          }
        >
          {value}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-0" />
    </Card>
  );
}
