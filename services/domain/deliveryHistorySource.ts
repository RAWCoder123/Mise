/**
 * Receipt-source classification for Log Delivery history.
 *
 * Ad-hoc Log Delivery posts tip `OPERATOR_RECEIPT_SOURCE`. Order-path Mark
 * Received posts tip `SUPPLIER_DELIVERY_RECEIPT_SOURCE`. History used to show
 * both as identical quantity rows, so operators could not tell which path
 * increased on-hand. Soft-read only — never invent a supplier from free text
 * beyond the bounded metadata key already stamped by the write path.
 *
 * Reuses tip inventory ledger receipt-source constants so classification stays
 * aligned with the allowlist / provenance guards.
 */

import {
  OPERATOR_RECEIPT_SOURCE,
  SUPPLIER_DELIVERY_RECEIPT_SOURCE
} from "./inventoryLedger";

export type DeliveryHistorySourceKind =
  | "operator_receipt"
  | "supplier_delivery"
  | "other";

/** Soft-null supplier display name from receipt metadata. */
export function supplierNameFromDeliveryMetadata(
  metadata: Readonly<Record<string, unknown>> | undefined | null
): string | null {
  if (!metadata) return null;
  const raw = metadata.supplierName;
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/** Classify an inventory receipt source for history presentation. */
export function classifyDeliveryHistorySource(
  source: string | null | undefined
): DeliveryHistorySourceKind {
  const normalized = typeof source === "string" ? source.trim() : "";
  if (normalized === OPERATOR_RECEIPT_SOURCE) return "operator_receipt";
  if (normalized === SUPPLIER_DELIVERY_RECEIPT_SOURCE) return "supplier_delivery";
  return "other";
}
