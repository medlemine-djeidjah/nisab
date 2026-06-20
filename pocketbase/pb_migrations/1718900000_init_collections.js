/// <reference path="../pb_data/types.d.ts" />

// Nisab schema — all domain collections with per-user row-level isolation.
// Run automatically by `./pocketbase serve` (or `./pocketbase migrate up`).
//
// Every collection carries a required `user` relation to the built-in `users`
// auth collection, and identical API rules on all five actions so a user can
// only ever touch their own records:
//   @request.auth.id != "" && user = @request.auth.id

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");

    // Shared owner-only rule applied to all five collection actions.
    const ownerRule = '@request.auth.id != "" && user = @request.auth.id';
    const withOwnerRules = (def) => ({
      type: "base",
      listRule: ownerRule,
      viewRule: ownerRule,
      createRule: ownerRule,
      updateRule: ownerRule,
      deleteRule: ownerRule,
      ...def,
    });

    const userField = {
      type: "relation",
      name: "user",
      required: true,
      maxSelect: 1,
      collectionId: users.id,
      cascadeDelete: true,
    };
    const timestamps = [
      { type: "autodate", name: "created", onCreate: true, onUpdate: false },
      { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
    ];

    // --- profiles (1:1 with users) ---
    const profiles = new Collection(
      withOwnerRules({
        name: "profiles",
        fields: [
          userField,
          { type: "text", name: "currency", required: true },
          { type: "text", name: "country", required: true },
          { type: "bool", name: "halalMode" },
          {
            type: "select",
            name: "riskTolerance",
            maxSelect: 1,
            values: ["conservative", "moderate", "aggressive"],
          },
          { type: "number", name: "monthlyIncomeEstimate" },
          { type: "number", name: "dependents" },
          { type: "text", name: "financialGoalsSummary" },
          ...timestamps,
        ],
        indexes: [
          "CREATE UNIQUE INDEX idx_profiles_user ON profiles (user)",
        ],
      }),
    );
    app.save(profiles);

    // --- accounts ---
    const accounts = new Collection(
      withOwnerRules({
        name: "accounts",
        fields: [
          userField,
          { type: "text", name: "name", required: true },
          {
            type: "select",
            name: "type",
            maxSelect: 1,
            values: ["cash", "bank", "mobile_money", "investment"],
          },
          { type: "number", name: "balance" },
          { type: "text", name: "currency" },
          ...timestamps,
        ],
      }),
    );
    app.save(accounts);

    // --- transactions ---
    const transactions = new Collection(
      withOwnerRules({
        name: "transactions",
        fields: [
          userField,
          {
            type: "relation",
            name: "account",
            maxSelect: 1,
            collectionId: accounts.id,
            cascadeDelete: false,
          },
          { type: "date", name: "date" },
          { type: "number", name: "amount", required: true },
          {
            type: "select",
            name: "direction",
            required: true,
            maxSelect: 1,
            values: ["income", "expense"],
          },
          { type: "text", name: "category" },
          { type: "text", name: "merchant" },
          { type: "text", name: "note" },
          {
            type: "file",
            name: "receipt",
            maxSelect: 1,
            maxSize: 5242880,
            mimeTypes: [
              "image/jpeg",
              "image/png",
              "image/webp",
              "application/pdf",
            ],
          },
          {
            type: "select",
            name: "source",
            maxSelect: 1,
            values: ["manual", "csv", "receipt"],
          },
          { type: "bool", name: "aiCategorized" },
          ...timestamps,
        ],
      }),
    );
    app.save(transactions);

    // --- budgets ---
    const budgets = new Collection(
      withOwnerRules({
        name: "budgets",
        fields: [
          userField,
          { type: "text", name: "category", required: true },
          { type: "number", name: "monthlyLimit" },
          { type: "text", name: "period" },
          ...timestamps,
        ],
      }),
    );
    app.save(budgets);

    // --- goals ---
    const goals = new Collection(
      withOwnerRules({
        name: "goals",
        fields: [
          userField,
          { type: "text", name: "name", required: true },
          { type: "number", name: "targetAmount" },
          { type: "number", name: "currentAmount" },
          { type: "date", name: "targetDate" },
          { type: "number", name: "priority" },
          ...timestamps,
        ],
      }),
    );
    app.save(goals);

    // --- investment_plans ---
    const investmentPlans = new Collection(
      withOwnerRules({
        name: "investment_plans",
        fields: [
          userField,
          { type: "json", name: "inputsSnapshot", maxSize: 2000000 },
          { type: "json", name: "planJson", maxSize: 2000000 },
          { type: "json", name: "projectionJson", maxSize: 2000000 },
          { type: "bool", name: "halalMode" },
          ...timestamps,
        ],
      }),
    );
    app.save(investmentPlans);

    // --- holdings ---
    const holdings = new Collection(
      withOwnerRules({
        name: "holdings",
        fields: [
          userField,
          {
            type: "select",
            name: "assetType",
            maxSelect: 1,
            values: [
              "real_estate",
              "gold",
              "etf",
              "reit",
              "sme",
              "fixed_deposit",
              "livestock",
              "savings_circle",
              "bond",
            ],
          },
          { type: "text", name: "name", required: true },
          { type: "number", name: "amountInvested" },
          { type: "number", name: "currentValue" },
          { type: "text", name: "notes" },
          ...timestamps,
        ],
      }),
    );
    app.save(holdings);

    // --- chat_messages ---
    const chatMessages = new Collection(
      withOwnerRules({
        name: "chat_messages",
        fields: [
          userField,
          {
            type: "select",
            name: "role",
            required: true,
            maxSelect: 1,
            values: ["user", "assistant"],
          },
          { type: "text", name: "content", required: true },
          ...timestamps,
        ],
      }),
    );
    app.save(chatMessages);
  },
  (app) => {
    // Down — drop in reverse dependency order.
    for (const name of [
      "chat_messages",
      "holdings",
      "investment_plans",
      "goals",
      "budgets",
      "transactions",
      "accounts",
      "profiles",
    ]) {
      try {
        app.delete(app.findCollectionByNameOrId(name));
      } catch (_) {
        // already gone
      }
    }
  },
);
