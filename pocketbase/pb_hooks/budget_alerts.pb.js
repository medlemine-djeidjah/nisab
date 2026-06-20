/// <reference path="../pb_data/types.d.ts" />

// Phase 2 — nightly budget check (PocketBase scheduled hook).
//
// Each night, for every budget, sum the owning user's current-month expense
// transactions in that category. If spend exceeds the monthly limit, create a
// one-per-month `budget_overspend` notification (deduplicated by title).

cronAdd("budgetAlerts", "0 2 * * *", () => {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth(); // 0-based
  const pad = (n) => String(n).padStart(2, "0");
  const monthLabel = `${y}-${pad(m + 1)}`;
  const start = `${monthLabel}-01 00:00:00.000Z`;
  const nextY = m === 11 ? y + 1 : y;
  const nextM = m === 11 ? 0 : m + 1;
  const end = `${nextY}-${pad(nextM + 1)}-01 00:00:00.000Z`;

  let budgets = [];
  try {
    budgets = $app.findRecordsByFilter("budgets", "monthlyLimit > 0", "", 0, 0);
  } catch (err) {
    console.log("[budgetAlerts] failed to load budgets:", err);
    return;
  }

  for (const budget of budgets) {
    try {
      const user = budget.getString("user");
      const category = budget.getString("category");
      const limit = budget.getFloat("monthlyLimit");

      const txns = $app.findRecordsByFilter(
        "transactions",
        'user = {:user} && direction = "expense" && category = {:category} && date >= {:start} && date < {:end}',
        "",
        0,
        0,
        { user, category, start, end },
      );

      let spent = 0;
      for (const t of txns) spent += t.getFloat("amount");
      if (spent <= limit) continue;

      const title = `Over budget: ${category} (${monthLabel})`;

      // Skip if we already flagged this category for this month.
      const dupes = $app.findRecordsByFilter(
        "notifications",
        "user = {:user} && type = 'budget_overspend' && title = {:title}",
        "",
        1,
        0,
        { user, title },
      );
      if (dupes.length > 0) continue;

      const collection = $app.findCollectionByNameOrId("notifications");
      const rec = new Record(collection);
      rec.set("user", user);
      rec.set("type", "budget_overspend");
      rec.set("title", title);
      rec.set(
        "message",
        `You've spent ${spent.toFixed(2)} against a ${limit.toFixed(2)} limit in ${category} this month.`,
      );
      rec.set("read", false);
      $app.save(rec);
    } catch (err) {
      console.log("[budgetAlerts] budget check failed:", err);
    }
  }
});
