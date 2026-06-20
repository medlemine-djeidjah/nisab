import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "./categories";

export interface ParsedTransaction {
  date: string; // YYYY-MM-DD or ""
  amount: number; // always positive
  direction: "income" | "expense";
  category: string;
  merchant: string;
  note: string;
}

export interface CsvParseResult {
  rows: ParsedTransaction[];
  errors: string[];
}

/** Minimal RFC-4180 CSV tokenizer (handles quotes, escaped quotes, CRLF). */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let i = 0;

  while (i < text.length) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i += 2;
          continue;
        }
        inQuotes = false;
        i++;
        continue;
      }
      field += c;
      i++;
      continue;
    }
    if (c === '"') {
      inQuotes = true;
      i++;
      continue;
    }
    if (c === ",") {
      row.push(field);
      field = "";
      i++;
      continue;
    }
    if (c === "\r") {
      i++;
      continue;
    }
    if (c === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
      i++;
      continue;
    }
    field += c;
    i++;
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  // Drop fully-empty rows.
  return rows.filter((r) => !(r.length === 1 && r[0].trim() === ""));
}

const HEADER_ALIASES: Record<keyof ParsedTransaction, string[]> = {
  date: ["date", "transaction date", "posted"],
  amount: ["amount", "value", "debit/credit"],
  direction: ["direction", "type"],
  category: ["category"],
  merchant: ["merchant", "description", "payee", "memo", "details"],
  note: ["note", "notes", "comment"],
};

function buildHeaderMap(header: string[]): Partial<Record<keyof ParsedTransaction, number>> {
  const norm = header.map((h) => h.trim().toLowerCase());
  const map: Partial<Record<keyof ParsedTransaction, number>> = {};
  (Object.keys(HEADER_ALIASES) as (keyof ParsedTransaction)[]).forEach((key) => {
    const idx = norm.findIndex((h) => HEADER_ALIASES[key].includes(h));
    if (idx !== -1) map[key] = idx;
  });
  return map;
}

function normalizeDate(raw: string): string {
  const s = raw.trim();
  if (!s) return "";
  const d = new Date(s);
  if (!Number.isNaN(d.getTime())) return d.toISOString().slice(0, 10);
  return "";
}

/**
 * Parse a transactions CSV into structured rows. Requires an `amount` column;
 * direction is taken from a direction/type column, else inferred from the sign
 * (negative = expense). Category is kept only if it matches a known enum.
 */
export function parseTransactionsCsv(text: string): CsvParseResult {
  const grid = parseCsv(text);
  const errors: string[] = [];
  if (grid.length < 2) {
    return { rows: [], errors: ["CSV needs a header row and at least one data row."] };
  }

  const map = buildHeaderMap(grid[0]);
  if (map.amount === undefined) {
    return { rows: [], errors: ['Missing required "amount" column.'] };
  }

  const validExpense = new Set<string>(EXPENSE_CATEGORIES);
  const validIncome = new Set<string>(INCOME_CATEGORIES);
  const rows: ParsedTransaction[] = [];

  for (let r = 1; r < grid.length; r++) {
    const cols = grid[r];
    const cell = (k: keyof ParsedTransaction) =>
      map[k] !== undefined ? (cols[map[k]!] ?? "").trim() : "";

    const rawAmount = cell("amount").replace(/[^0-9.\-]/g, "");
    const amount = Number(rawAmount);
    if (!rawAmount || Number.isNaN(amount) || amount === 0) {
      errors.push(`Row ${r + 1}: invalid amount "${cell("amount")}".`);
      continue;
    }

    let direction: "income" | "expense";
    const dirRaw = cell("direction").toLowerCase();
    if (dirRaw === "income" || dirRaw === "expense") {
      direction = dirRaw;
    } else {
      direction = amount < 0 ? "expense" : "income";
    }

    const category = cell("category").toLowerCase();
    const keepCategory =
      direction === "expense"
        ? validExpense.has(category)
        : validIncome.has(category);

    rows.push({
      date: normalizeDate(cell("date")),
      amount: Math.abs(amount),
      direction,
      category: keepCategory ? category : "",
      merchant: cell("merchant"),
      note: cell("note"),
    });
  }

  return { rows, errors };
}
