/// <reference path="../pb_data/types.d.ts" />

// CSV import — implemented in the Next.js app layer, NOT here.
//
// Rationale: CSV parsing/validation lives in `src/lib/finance/csv.ts` (unit-
// tested RFC-4180 tokenizer + header mapping) and is driven by the
// `importTransactionsCsvAction` server action, which creates `transactions`
// records as the authenticated user (subject to the per-user API rules). This
// keeps the import logic testable and reuses the app's category enums.
//
// If you later want imports to run server-side in PocketBase (e.g. for very
// large files or scheduled imports), port that logic into a routerAdd handler
// here.
