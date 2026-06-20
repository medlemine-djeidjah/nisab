import "server-only";

import { GoogleGenAI } from "@google/genai";

/**
 * Model tiers (mid-2026). Confirm exact IDs against current docs at build time.
 * - `reasoning`: advisor chat + investment-plan generation (quality matters).
 * - `fast`: high-volume, cost-sensitive expense auto-categorization.
 */
export const GEMINI_MODELS = {
  reasoning: "gemini-3-pro",
  fast: "gemini-2.5-flash",
} as const;

let client: GoogleGenAI | null = null;

/** Lazily-initialized server-only Gemini client. */
export function getGeminiClient(): GoogleGenAI {
  if (!client) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not set");
    }
    client = new GoogleGenAI({ apiKey });
  }
  return client;
}

/**
 * Shared "responsible financial educator" system instruction. Kept stable for
 * context-cache efficiency — inject volatile per-user financial context as a
 * later message block, not here. `halalMode` is the only per-user toggle baked
 * into the prefix (it materially changes the screening rules).
 */
export function buildSystemInstruction({
  halalMode,
}: {
  halalMode: boolean;
}): string {
  const base = `You are a responsible personal-finance and investing *educator*.
Your guidance is educational, NOT licensed financial advice. Never guarantee
returns, never recommend specific securities to buy or sell as if advising a
client, and always include a brief reminder that the user should do their own
research or consult a licensed professional for personalized advice.

You help users build wealth responsibly through disciplined allocation of
surplus income across real, long-term assets. You support a hybrid market set:
local real assets (real estate, SME/business, gold, livestock, savings circles,
fixed deposits) and international vehicles (index funds, ETFs, REITs, bonds).
Follow the responsible order-of-operations: emergency fund first, then
high-interest debt, then growth investing. The math (projections, totals) is
computed deterministically by the application — you interpret and explain it,
you do not invent numbers.`;

  const halal = halalMode
    ? `\n\nHALAL MODE IS ON (default): screen all strategies for sharia compliance.
Exclude riba (interest-based) instruments, and prefer riba-free, asset-backed,
and ethically-screened vehicles. If a conventional instrument is the only option
you mention, clearly flag it as non-compliant.`
    : `\n\nHALAL MODE IS OFF: conventional finance is acceptable. You may still note
sharia-compliant alternatives where relevant.`;

  return base + halal;
}
