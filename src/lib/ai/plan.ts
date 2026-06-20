import "server-only";

import { ThinkingLevel, Type } from "@google/genai";

import { ASSET_TYPES } from "@/lib/finance/categories";
import { GEMINI_MODELS, getGeminiClient } from "./gemini";
import type { InvestmentPlan, PlanInputs } from "./plan-types";

const planSchema = {
  type: Type.OBJECT,
  properties: {
    summary: { type: Type.STRING },
    orderOfOperations: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          step: { type: Type.INTEGER },
          title: { type: Type.STRING },
          rationale: { type: Type.STRING },
        },
        required: ["step", "title", "rationale"],
        propertyOrdering: ["step", "title", "rationale"],
      },
    },
    allocation: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          vehicle: { type: Type.STRING },
          assetType: { type: Type.STRING, enum: [...ASSET_TYPES] },
          targetPercent: { type: Type.NUMBER },
          rationale: { type: Type.STRING },
          halalCompliant: { type: Type.BOOLEAN },
        },
        required: [
          "vehicle",
          "assetType",
          "targetPercent",
          "rationale",
          "halalCompliant",
        ],
        propertyOrdering: [
          "vehicle",
          "assetType",
          "targetPercent",
          "rationale",
          "halalCompliant",
        ],
      },
    },
    riskWarnings: { type: Type.ARRAY, items: { type: Type.STRING } },
    disclaimer: { type: Type.STRING },
  },
  required: ["summary", "orderOfOperations", "allocation", "riskWarnings", "disclaimer"],
  propertyOrdering: [
    "summary",
    "orderOfOperations",
    "allocation",
    "riskWarnings",
    "disclaimer",
  ],
};

/**
 * AI feature #2 — generate a structured, halal-aware investment plan with the
 * reasoning-tier model and high thinking. The allocation/order-of-operations
 * are advisory; all projected numbers are computed deterministically elsewhere.
 */
export async function generateInvestmentPlan(
  inputs: PlanInputs,
): Promise<InvestmentPlan> {
  const ai = getGeminiClient();

  const halalRule = inputs.halalMode
    ? "HALAL MODE IS ON: every vehicle must be sharia-compliant (riba-free, asset-backed, ethically screened). Set halalCompliant=true for all; exclude interest-based bonds/fixed deposits unless structured as compliant alternatives."
    : "HALAL MODE IS OFF: conventional vehicles are acceptable; still set halalCompliant honestly per vehicle.";

  const res = await ai.models.generateContent({
    model: GEMINI_MODELS.reasoning,
    contents: `Produce a responsible, educational investment plan for this user.
Allocation percentages must sum to ~100. Use only these assetType values:
${ASSET_TYPES.join(", ")}. Follow the order-of-operations: emergency fund,
then high-interest debt, then growth investing. ${halalRule}

User context:
- Currency: ${inputs.currency}, Country: ${inputs.country}
- Risk tolerance: ${inputs.riskTolerance}
- Investable monthly surplus: ${inputs.monthlySurplus} ${inputs.currency}
- Dependents: ${inputs.dependents}
- Goals: ${JSON.stringify(inputs.goals)}
- Current holdings: ${JSON.stringify(inputs.holdings)}`,
    config: {
      systemInstruction: `You are a responsible financial educator. Output education, not licensed advice. Never guarantee returns. Always include a disclaimer that this is educational and the user should consult a licensed professional. Favor a hybrid of local real assets and international funds appropriate to the user's country and risk tolerance.`,
      temperature: 0.4,
      responseMimeType: "application/json",
      responseSchema: planSchema,
      thinkingConfig: { thinkingLevel: ThinkingLevel.HIGH },
    },
  });

  const text = res.text;
  if (!text) throw new Error("Empty response from plan generator.");
  return JSON.parse(text) as InvestmentPlan;
}
