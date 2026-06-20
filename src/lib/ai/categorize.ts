import "server-only";

import { Type } from "@google/genai";

import { EXPENSE_CATEGORIES } from "@/lib/finance/categories";
import { GEMINI_MODELS, getGeminiClient } from "./gemini";

export interface CategorizationInput {
  id: string;
  merchant: string;
  note: string;
  amount: number;
}

export interface CategorizationResult {
  id: string;
  category: string;
}

/**
 * Batch-classify expense transactions into the fixed expense-category enum
 * using the fast/cheap Gemini tier with a structured-output schema. Thinking is
 * disabled (budget 0) — this is high-volume, low-reasoning work.
 */
export async function categorizeExpenses(
  items: CategorizationInput[],
): Promise<CategorizationResult[]> {
  if (items.length === 0) return [];

  const ai = getGeminiClient();
  const allowed = EXPENSE_CATEGORIES.join(", ");
  const lines = items
    .map(
      (i) =>
        `- id=${i.id} | merchant="${i.merchant}" | note="${i.note}" | amount=${i.amount}`,
    )
    .join("\n");

  const res = await ai.models.generateContent({
    model: GEMINI_MODELS.fast,
    contents: `Classify each expense into exactly one category from: ${allowed}.
Use "other" when unsure. Return exactly one result per input id.

Transactions:
${lines}`,
    config: {
      systemInstruction:
        "You are an expense-categorization engine. Respond only with the structured JSON array.",
      temperature: 0,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            category: { type: Type.STRING, enum: [...EXPENSE_CATEGORIES] },
          },
          required: ["id", "category"],
          propertyOrdering: ["id", "category"],
        },
      },
      thinkingConfig: { thinkingBudget: 0 },
    },
  });

  const text = res.text;
  if (!text) return [];

  try {
    const parsed = JSON.parse(text) as CategorizationResult[];
    const valid = new Set<string>(EXPENSE_CATEGORIES);
    return parsed.filter((p) => p?.id && valid.has(p.category));
  } catch {
    return [];
  }
}
