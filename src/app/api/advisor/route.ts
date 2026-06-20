import { ThinkingLevel } from "@google/genai";

import { GEMINI_MODELS, buildSystemInstruction, getGeminiClient } from "@/lib/ai/gemini";
import { getOverview } from "@/lib/data/stats";
import { createServerClient } from "@/lib/pb/server";
import type { Goal } from "@/lib/data/types";
import type { Holding } from "@/lib/data/holdings";

export const dynamic = "force-dynamic";

interface ChatRecord {
  role: string;
  content: string;
}

export async function POST(request: Request) {
  const pb = await createServerClient();
  if (!pb.authStore.isValid || !pb.authStore.record) {
    return new Response("Unauthorized", { status: 401 });
  }
  const userId = pb.authStore.record.id;

  let message: string;
  try {
    const body = (await request.json()) as { message?: string };
    message = (body.message ?? "").trim();
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  if (!message) return new Response("Empty message", { status: 400 });

  // Load context + history BEFORE recording the new turn.
  const [profile, overview, goalRecs, holdingRecs, historyRecs] = await Promise.all([
    pb.collection("profiles").getFirstListItem(`user = "${userId}"`).catch(() => null),
    getOverview(),
    pb.collection("goals").getFullList({ sort: "priority" }).catch(() => []),
    pb.collection("holdings").getFullList().catch(() => []),
    pb
      .collection("chat_messages")
      .getList(1, 10, { sort: "-created" })
      .then((r) => r.items.reverse())
      .catch(() => []),
  ]);

  const halalMode = Boolean(profile?.halalMode);
  const goals = goalRecs as unknown as Goal[];
  const holdings = holdingRecs as unknown as Holding[];

  // Context caching: Gemini 2.5/3 apply *implicit* prefix caching automatically,
  // so we keep the prefix byte-identical across turns to earn cache hits — the
  // stable system instruction comes first, the volatile per-user financial
  // snapshot follows as a separate content block, then the conversation. (No
  // explicit caches.create: our stable prefix is below the minimum cacheable
  // size; implicit caching is the correct mechanism here.)
  const systemInstruction = buildSystemInstruction({ halalMode });
  const contextBlock = `Current user financial snapshot (use these real numbers; do not invent figures):
- Currency: ${profile?.currency ?? "USD"}, Country: ${profile?.country ?? "?"}
- Risk tolerance: ${profile?.riskTolerance ?? "moderate"}, Dependents: ${profile?.dependents ?? 0}
- This month — income: ${overview.monthIncome}, expenses: ${overview.monthExpense}, surplus: ${overview.monthSurplus}
- Goals: ${JSON.stringify(goals.map((g) => ({ name: g.name, target: g.targetAmount, saved: g.currentAmount, priority: g.priority })))}
- Holdings: ${JSON.stringify(holdings.map((h) => ({ type: h.assetType, name: h.name, value: h.currentValue })))}`;

  const history = (historyRecs as unknown as ChatRecord[]).map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));

  const contents = [
    { role: "user", parts: [{ text: contextBlock }] },
    { role: "model", parts: [{ text: "Understood — I'll use this context." }] },
    ...history,
    { role: "user", parts: [{ text: message }] },
  ];

  // Record the user's turn (best-effort).
  await pb
    .collection("chat_messages")
    .create({ user: userId, role: "user", content: message })
    .catch(() => null);

  const ai = getGeminiClient();
  const encoder = new TextEncoder();

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let full = "";
      try {
        const result = await ai.models.generateContentStream({
          model: GEMINI_MODELS.reasoning,
          contents,
          config: {
            systemInstruction,
            thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          },
        });
        for await (const chunk of result) {
          const t = chunk.text;
          if (t) {
            full += t;
            controller.enqueue(encoder.encode(t));
          }
        }
      } catch {
        const msg = "\n\n[Sorry — I couldn't generate a response. Check GEMINI_API_KEY.]";
        full += msg;
        controller.enqueue(encoder.encode(msg));
      } finally {
        controller.close();
        await pb
          .collection("chat_messages")
          .create({ user: userId, role: "assistant", content: full })
          .catch(() => null);
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
