/**
 * Bounded stockout reason categories stored on inventory_events.reason_code.
 * Free-text notes remain optional metadata for named reasons; structured codes
 * enable learning about why coverage reached zero without inventing quantities
 * or forecasts. Catch-all `other` still requires a note (tip other-reason note
 * evidence) so the reason stays explainable.
 */

export const STOCKOUT_REASON_CODES = [
  "under_ordered",
  "unexpected_demand",
  "delivery_missed",
  "spoilage_cleared",
  "theft_loss",
  "other"
] as const;

/** Alias kept for ledger / migration pin tests that name the inventory allowlist. */
export const INVENTORY_STOCKOUT_REASON_CODES = STOCKOUT_REASON_CODES;

export type StockoutReasonCode = (typeof STOCKOUT_REASON_CODES)[number];

export type InventoryStockoutReasonCode = StockoutReasonCode;

/** Categories that should elevate purchasing / coverage attention. */
export const HIGH_ATTENTION_STOCKOUT_REASON_CODES = new Set<StockoutReasonCode>([
  "under_ordered",
  "unexpected_demand",
  "delivery_missed"
]);

const STOCKOUT_REASON_CODE_SET = new Set<string>(STOCKOUT_REASON_CODES);

export function isStockoutReasonCode(value: string): value is StockoutReasonCode {
  return STOCKOUT_REASON_CODE_SET.has(value);
}

export function isInventoryStockoutReasonCode(
  value: unknown
): value is InventoryStockoutReasonCode {
  return typeof value === "string" && isStockoutReasonCode(value);
}

/**
 * Ledger / outbox rejection reason for stockout evidence gaps.
 * Returns null when evidence is complete or the event is not stockout.
 *
 * Exact stored codes only: miseValidation may normalize operator input before
 * submit, but the ledger and database reject padded or case-variant values so
 * the NOT VALID CHECK and BEFORE INSERT trigger stay aligned.
 */
export function validateStockoutEvidence(input: {
  eventType: string;
  reasonCode: string | null;
}): string | null {
  if (input.eventType !== "stockout") return null;

  if (input.reasonCode == null || input.reasonCode.trim() === "") {
    return "stockout_requires_reason";
  }
  if (!isStockoutReasonCode(input.reasonCode)) {
    return "invalid_stockout_reason";
  }
  return null;
}

/**
 * Requires an allowlisted stockout reason. Blank or unknown values fail closed
 * so stockout events always carry comparable learning evidence.
 */
export function requireStockoutReasonCode(value: unknown): StockoutReasonCode {
  if (value === null || value === undefined || value === "") {
    throw new Error("Choose a stockout reason.");
  }
  if (typeof value !== "string") {
    throw new Error("Choose a stockout reason.");
  }
  const normalized = value.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (!normalized) {
    throw new Error("Choose a stockout reason.");
  }
  if (!isStockoutReasonCode(normalized)) {
    throw new Error("Choose a supported stockout reason.");
  }
  return normalized;
}

export function stockoutReasonMessageKey(
  code: StockoutReasonCode | null | undefined
): `stockout.reason.${StockoutReasonCode}` | "stockout.reason.unspecified" {
  if (code && isStockoutReasonCode(code)) {
    return `stockout.reason.${code}`;
  }
  return "stockout.reason.unspecified";
}
