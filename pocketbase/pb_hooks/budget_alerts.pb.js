/// <reference path="../pb_data/types.d.ts" />

// Phase 2 — nightly budget/goal check (PocketBase scheduled hook).
//
// Planned: a cron job that, for each user, compares the current period's
// spending against their budgets and flags overspending as an in-app
// notification record. Not implemented yet — scaffolded here so the scheduled
// logic lives in pb_hooks per the project plan.
//
// Example shape to fill in during Phase 2:
//
// cronAdd("budgetAlerts", "0 2 * * *", () => {
//   // 1. load budgets grouped by user
//   // 2. sum the period's expense transactions per category
//   // 3. create a notification record where spend > monthlyLimit
// });
