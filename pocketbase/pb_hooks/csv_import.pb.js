/// <reference path="../pb_data/types.d.ts" />

// Phase 1 — CSV import processor (PocketBase JS hook).
//
// Planned: accept an uploaded CSV (custom route or a record event on an
// `imports` collection), parse rows, and create `transactions` records for the
// owning user. Not implemented yet — scaffolded here so the backend logic lives
// in pb_hooks per the project plan.
//
// Example shape to fill in during Phase 1:
//
// routerAdd("POST", "/api/nisab/import-csv", (e) => {
//   // 1. require auth (e.auth)
//   // 2. read uploaded file from e.request
//   // 3. parse CSV -> rows
//   // 4. create transactions with user = e.auth.id, source = "csv"
//   // 5. return summary
// });
