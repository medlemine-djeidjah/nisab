import { AdvisorChat } from "@/components/advisor/chat";
import { createServerClient } from "@/lib/pb/server";

interface ChatRecord {
  role: string;
  content: string;
}

export default async function AdvisorPage() {
  const pb = await createServerClient();

  const records = await pb
    .collection("chat_messages")
    .getFullList({ sort: "created" })
    .catch(() => []);

  const initial = (records as unknown as ChatRecord[]).map((m) => ({
    role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
    content: m.content,
  }));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Advisor</h1>
        <p className="text-sm text-muted-foreground">
          A context-aware coach. Educational guidance, not licensed financial
          advice.
        </p>
      </div>
      <AdvisorChat initial={initial} />
    </div>
  );
}
