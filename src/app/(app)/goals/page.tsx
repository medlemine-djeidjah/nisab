import { GoalForm } from "@/components/goals/goal-form";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { listGoals } from "@/lib/data/goals";
import { formatMoney } from "@/lib/finance/format";
import {
  deleteGoalAction,
  seedStarterGoalsAction,
  updateGoalProgressAction,
} from "@/lib/goals/actions";
import { createServerClient } from "@/lib/pb/server";

export default async function GoalsPage() {
  const pb = await createServerClient();
  const userId = pb.authStore.record!.id;
  const profile = await pb
    .collection("profiles")
    .getFirstListItem(`user = "${userId}"`)
    .catch(() => null);
  const currency = (profile?.currency as string) || "USD";

  const goals = await listGoals();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Goals</h1>
        {goals.length === 0 && (
          <form action={seedStarterGoalsAction}>
            <Button type="submit" variant="secondary" size="sm">
              Add starter goals
            </Button>
          </form>
        )}
      </div>

      <p className="text-sm text-muted-foreground">
        Fund goals in the responsible order: emergency fund first, then
        high-interest debt, then growth investing.
      </p>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">New goal</CardTitle>
          <CardDescription>Set a target and track progress.</CardDescription>
        </CardHeader>
        <CardContent>
          <GoalForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Your goals</CardTitle>
        </CardHeader>
        <CardContent>
          {goals.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No goals yet.
            </p>
          ) : (
            <ul className="space-y-5">
              {goals.map((g) => {
                const pct =
                  g.targetAmount > 0
                    ? (g.currentAmount / g.targetAmount) * 100
                    : 0;
                const done = g.targetAmount > 0 && g.currentAmount >= g.targetAmount;
                return (
                  <li key={g.id} className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">
                        <span className="mr-2 text-muted-foreground">
                          #{g.priority}
                        </span>
                        {g.name}
                        {done && <span className="ml-2 text-emerald-600">✓</span>}
                      </span>
                      <span className="tabular-nums text-muted-foreground">
                        {formatMoney(g.currentAmount, currency)} /{" "}
                        {formatMoney(g.targetAmount, currency)}
                      </span>
                    </div>
                    <Progress
                      value={pct}
                      indicatorClassName={done ? "bg-emerald-600" : undefined}
                    />
                    <div className="flex items-center justify-between gap-2">
                      <form
                        action={updateGoalProgressAction}
                        className="flex items-center gap-2"
                      >
                        <input type="hidden" name="id" value={g.id} />
                        <Input
                          name="currentAmount"
                          type="number"
                          step="any"
                          min="0"
                          defaultValue={g.currentAmount}
                          className="h-8 w-32"
                        />
                        <Button type="submit" variant="outline" size="sm">
                          Update
                        </Button>
                      </form>
                      <form action={deleteGoalAction}>
                        <input type="hidden" name="id" value={g.id} />
                        <Button type="submit" variant="ghost" size="sm">
                          Delete
                        </Button>
                      </form>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
