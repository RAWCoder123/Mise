/**
 * Inventory detail ledger actions available on the operator form.
 * Query-param deep links may request one; unknown or missing values fail
 * closed to receipt (count moved to dedicated count-session workflows).
 * Staff-waste-only memberships still force waste in the screen layer.
 */

export const INVENTORY_OPERATOR_ACTIONS = ["receipt", "waste", "stockout"] as const;

export type InventoryOperatorAction = (typeof INVENTORY_OPERATOR_ACTIONS)[number];

export function parseInventoryOperatorAction(
  value: string | null | undefined
): InventoryOperatorAction {
  const normalized = typeof value === "string" ? value.trim().toLowerCase() : "";
  if ((INVENTORY_OPERATOR_ACTIONS as readonly string[]).includes(normalized)) {
    return normalized as InventoryOperatorAction;
  }
  return "receipt";
}

export function resolveInventoryOperatorAction(input: {
  requested: InventoryOperatorAction;
  staffWasteOnly: boolean;
}): InventoryOperatorAction {
  if (input.staffWasteOnly) return "waste";
  return input.requested;
}
