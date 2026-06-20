/// <reference path="../pb_data/types.d.ts" />

// Phase 2 — in-app notifications (e.g. budget overspend flagged by the nightly
// cron hook). Records are created by the scheduled superuser job and read by
// the owning user, so the API rules stay owner-scoped.

migrate(
  (app) => {
    const users = app.findCollectionByNameOrId("users");
    const ownerRule = '@request.auth.id != "" && user = @request.auth.id';

    const notifications = new Collection({
      type: "base",
      name: "notifications",
      listRule: ownerRule,
      viewRule: ownerRule,
      createRule: ownerRule,
      updateRule: ownerRule,
      deleteRule: ownerRule,
      fields: [
        {
          type: "relation",
          name: "user",
          required: true,
          maxSelect: 1,
          collectionId: users.id,
          cascadeDelete: true,
        },
        {
          type: "select",
          name: "type",
          maxSelect: 1,
          values: ["budget_overspend", "goal_milestone", "info"],
        },
        { type: "text", name: "title", required: true },
        { type: "text", name: "message" },
        { type: "bool", name: "read" },
        { type: "autodate", name: "created", onCreate: true, onUpdate: false },
        { type: "autodate", name: "updated", onCreate: true, onUpdate: true },
      ],
      indexes: [
        "CREATE INDEX idx_notifications_user ON notifications (user)",
      ],
    });
    app.save(notifications);
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId("notifications"));
    } catch (_) {
      // already gone
    }
  },
);
