import type {
  InventoryEvent,
  InventoryEventAcceptance,
  InventoryEventInput,
  InventoryEventType
} from "./inventoryLedger";
import { acceptInventoryEvent } from "./inventoryLedger";
import { onHandLimitRejectionReason } from "./inventoryOnHandGuard";

const eventTypes = new Set<InventoryEventType>([
  "receipt",
  "count",
  "waste",
  "stockout",
  "usage",
  "adjustment",
  "transfer",
  "correction"
]);

/**
 * Converts the PostgREST representation returned by record_inventory_event
 * into the domain shape. This is deliberately strict so a malformed or stale
 * RPC contract is retried instead of being recorded as accepted on-device.
 */
export function normalizeInventoryEventRecord(value: unknown): InventoryEvent {
  const record = unwrapRecord(value);
  const eventType = requireString(record.event_type, "event_type");
  if (!eventTypes.has(eventType as InventoryEventType)) {
    throw new Error("inventory_rpc_invalid_event_type");
  }
  const canonicalUnit = requireString(record.canonical_unit, "canonical_unit");
  if (canonicalUnit !== "g" && canonicalUnit !== "ml" && canonicalUnit !== "each") {
    throw new Error("inventory_rpc_invalid_canonical_unit");
  }

  const sequence = Number(record.sequence);
  const quantity = Number(record.quantity);
  if (!Number.isSafeInteger(sequence) || sequence < 1) {
    throw new Error("inventory_rpc_invalid_sequence");
  }
  if (!Number.isFinite(quantity)) throw new Error("inventory_rpc_invalid_quantity");

  return {
    id: requireString(record.id, "id"),
    sequence,
    restaurantId: requireString(record.restaurant_id, "restaurant_id"),
    inventoryItemId: requireString(record.inventory_item_id, "inventory_item_id"),
    eventType: eventType as InventoryEventType,
    quantity,
    canonicalUnit,
    projectionApplied: record.projection_applied === false ? false : true,
    effectiveAt: requireTimestamp(record.effective_at, "effective_at"),
    recordedAt: requireTimestamp(record.recorded_at, "recorded_at"),
    actorUserId: optionalString(record.actor_user_id),
    source: requireString(record.source, "source"),
    sourceReference: optionalString(record.source_reference),
    reasonCode: optionalString(record.reason_code),
    clientEventId: requireString(record.client_event_id, "client_event_id"),
    idempotencyKey: requireString(record.idempotency_key, "idempotency_key"),
    supersedesEventId: optionalString(record.supersedes_event_id),
    metadata: normalizeMetadata(record.metadata)
  };
}

/**
 * Only deterministic database rejections become terminal outbox results.
 * Authentication, authorization, connectivity, and unknown server errors
 * return null so the caller can surface or retry them.
 *
 * Hosted projection uses one 22023 on-hand message for both floor and ceiling.
 * Pass `eventType` so receipt overflow is not labeled as insufficient stock.
 */
export function inventoryEventRejectionFromRpcError(
  error: unknown,
  options?: { eventType?: InventoryEventType | null }
): InventoryEventAcceptance | null {
  const record = isRecord(error) ? error : {};
  const code = typeof record.code === "string" ? record.code : "";
  const message = typeof record.message === "string" ? record.message.toLowerCase() : "";

  if (code === "23505") {
    return {
      status: "conflict",
      reason: message.includes("already been superseded")
        ? "event_already_superseded"
        : "idempotency_payload_mismatch",
      existingEvent: null
    };
  }
  if (code === "23503") {
    return {
      status: "conflict",
      reason: message.includes("superseded")
        ? "superseded_event_not_found"
        : "inventory_item_not_found",
      existingEvent: null
    };
  }
  if (code === "22023") {
    return {
      status: "rejected",
      reason: rejectionReason(message, options?.eventType)
    };
  }
  return null;
}

export function inventoryEventRpcArguments(input: InventoryEventInput) {
  return {
    p_restaurant_id: input.restaurantId,
    p_inventory_item_id: input.inventoryItemId,
    p_event_type: input.eventType,
    p_quantity: input.quantity,
    p_canonical_unit: input.canonicalUnit,
    p_effective_at: input.effectiveAt,
    p_source: input.source,
    p_client_event_id: input.clientEventId,
    p_idempotency_key: input.idempotencyKey,
    p_source_reference: input.sourceReference,
    p_reason_code: input.reasonCode,
    p_supersedes_event_id: input.supersedesEventId,
    p_metadata: input.metadata
  };
}

export function createInMemoryInventoryEventRecorder(input: {
  actorUserId: string;
  idFor: (event: InventoryEventInput) => string;
  now?: () => string;
}) {
  const events: InventoryEvent[] = [];

  async function record(candidate: InventoryEventInput): Promise<InventoryEventAcceptance> {
    const acceptance = acceptInventoryEvent({
      existingEvents: events,
      candidate,
      authority: {
        id: input.idFor(candidate),
        actorUserId: input.actorUserId,
        recordedAt: (input.now ?? (() => new Date().toISOString()))()
      }
    });
    if (acceptance.status === "accepted") events.push(acceptance.event);
    return acceptance;
  }

  function list(options?: {
    restaurantId?: string;
    eventTypes?: InventoryEventType[];
    limit?: number;
    since?: string;
  }): InventoryEvent[] {
    let filtered = [...events];
    if (options?.restaurantId) {
      filtered = filtered.filter((event) => event.restaurantId === options.restaurantId);
    }
    if (options?.eventTypes?.length) {
      const allowed = new Set(options.eventTypes);
      filtered = filtered.filter((event) => allowed.has(event.eventType));
    }
    if (options?.since) {
      const sinceMs = Date.parse(options.since);
      if (Number.isFinite(sinceMs)) {
        filtered = filtered.filter((event) => Date.parse(event.recordedAt) >= sinceMs);
      }
    }
    filtered.sort(
      (left, right) =>
        Date.parse(right.recordedAt) - Date.parse(left.recordedAt) ||
        right.sequence - left.sequence ||
        left.id.localeCompare(right.id)
    );
    if (options?.limit != null && Number.isFinite(options.limit) && options.limit >= 0) {
      return filtered.slice(0, options.limit);
    }
    return filtered;
  }

  return { record, list };
}

function unwrapRecord(value: unknown): Record<string, unknown> {
  const candidate = Array.isArray(value) ? value[0] : value;
  if (!isRecord(candidate)) throw new Error("inventory_rpc_invalid_response");
  return candidate;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function requireString(value: unknown, field: string) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`inventory_rpc_invalid_${field}`);
  }
  return value;
}

function optionalString(value: unknown) {
  return typeof value === "string" && value.trim() ? value : null;
}

function requireTimestamp(value: unknown, field: string) {
  const timestamp = requireString(value, field);
  if (!Number.isFinite(Date.parse(timestamp))) {
    throw new Error(`inventory_rpc_invalid_${field}`);
  }
  return timestamp;
}

function normalizeMetadata(value: unknown): Readonly<Record<string, unknown>> {
  if (value === null || value === undefined) return {};
  if (!isRecord(value)) throw new Error("inventory_rpc_invalid_metadata");
  return Object.freeze({ ...value });
}

function rejectionReason(message: string, eventType?: InventoryEventType | null) {
  // Match ahead of the generic "quantity" / zero-quantity branches — the hosted
  // message names on-hand zeroing without using the phrase "zero quantity".
  if (message.includes("already zero") || message.includes("stockout would not change")) {
    return "noop_stockout";
  }
  // Match before the generic "evidence" substring so forged Mise attribution
  // settles as a terminal outbox reason.
  if (message.includes("mise attribution")) return "forged_mise_attribution_source";
  // Match before the generic "evidence" substring so forged count-session
  // provenance settles as a terminal outbox reason. Ahead of tip receipt/
  // generic evidence matchers; those messages do not contain this phrase.
  if (message.includes("count-session provenance")) {
    return "forged_approve_count_session_source";
  }
  // Match before tip "receipt source" — the forged-provenance hosted message
  // also contains that substring ("Supplier delivery receipt source requires…").
  // Tip order-path supplier-attribution messages also begin with "supplier
  // delivery…", so they settle here rather than as ad-hoc missing_supplier.
  if (message.includes("supplier delivery")) return "invalid_supplier_delivery_reference";
  // Match before the generic "event type" / "evidence" substrings so an
  // unsupported receipt source settles as a terminal outbox reason.
  if (message.includes("receipt source")) return "unsupported_receipt_source";
  // Match before the generic "event type" / "evidence" substrings so a mismatched
  // operator_* source settles as a terminal outbox reason.
  if (message.includes("operator source must match")) {
    return "mismatched_operator_source";
  }
  // Match after tip "supplier delivery" — hosted operator-receipt supplier
  // attribution names the durable supplier contract without that prefix.
  // `message` is already lowercased by inventoryEventRejectionFromRpcError.
  if (
    message.includes("durable supplier identity") ||
    message.includes("must match the inventory item supplier") ||
    message.includes("durable supplier uuid")
  ) {
    if (message.includes("must match")) return "supplier_mismatch";
    if (message.includes("uuid")) return "invalid_supplier";
    return "missing_supplier";
  }
  // Hosted projection / purchase authority: "Inventory item canonical conversion is not verified".
  // Must be checked before the "canonical unit" substring so conversion failures do not
  // collapse into invalid_canonical_unit.
  if (message.includes("canonical conversion")) return "canonical_conversion_unverified";
  // Match before the generic "event type" / "evidence" substrings so an
  // unsupported transfer source settles as a terminal outbox reason.
  // Ahead of tip transfer-location matchers; those messages do not contain
  // "transfer source".
  if (message.includes("transfer source")) return "unsupported_transfer_source";
  // Match before the generic "event type" / "evidence" substrings so an
  // unsupported waste source settles as a terminal outbox reason.
  // Ahead of tip waste-reason matchers; those messages say "waste events" /
  // "waste reason" and do not contain "waste source".
  if (message.includes("waste source")) return "unsupported_waste_source";
  // Match before the generic "event type" / "evidence" substrings so an
  // unsupported stockout source settles as a terminal outbox reason.
  // Ahead of tip noop_stockout / length / slug matchers; those messages do not
  // contain "stockout source". noop_stockout is already matched earlier via
  // "already zero" / "stockout would not change".
  if (message.includes("stockout source")) return "unsupported_stockout_source";
  // Match before the generic "event type" / "evidence" substrings so an
  // unsupported usage source settles as a terminal outbox reason.
  // Ahead of tip length / slug / generic evidence matchers; those messages do
  // not contain "usage source".
  if (message.includes("usage source")) return "unsupported_usage_source";
  // Match before the generic "event type" / "evidence" substrings so an
  // unsupported adjustment source settles as a terminal outbox reason.
  // Ahead of tip length / slug / generic evidence matchers; those messages do
  // not contain "adjustment source".
  if (message.includes("adjustment source")) return "unsupported_adjustment_source";
  // Match before the generic "evidence" substring so transfer-location failures
  // settle as terminal outbox reasons instead of incomplete_evidence.
  if (message.includes("transfer events require from and to storage location")) {
    return "transfer_requires_locations";
  }
  if (message.includes("transfer storage locations are invalid")) {
    return "invalid_transfer_locations";
  }
  // Match before the generic "quantity" substring so transfer quantity_moved
  // failures settle as terminal outbox reasons instead of invalid_quantity.
  // Soft-seq: after tip transfer-location matchers; those messages do not
  // contain "quantity_moved".
  if (message.includes("transfer events require a positive quantity_moved")) {
    return "transfer_requires_quantity_moved";
  }
  // Match before the generic "evidence" substring so transfer-reason failures
  // settle as terminal outbox reasons instead of incomplete_evidence.
  // Soft-seq: after tip transfer-location / quantity_moved matchers (distinct
  // "from and to storage location" / "quantity_moved" phrases) and ahead of tip
  // waste-reason / length / generic evidence; those messages do not contain
  // "transfer events require a reason code" / "transfer reason code is not allowed".
  if (message.includes("transfer events require a reason code")) {
    return "transfer_requires_reason";
  }
  if (message.includes("transfer reason code is not allowed")) {
    return "invalid_transfer_reason";
  }
  // Match before the generic "evidence" substring so oversized evidence fields
  // settle as terminal outbox reasons instead of incomplete_evidence.
  // Ahead of tip waste-reason / length matchers; those messages do not contain
  // these bounded-size phrases.
  if (message.includes("metadata exceeds the bounded size")) return "oversized_metadata";
  if (message.includes("source reference exceeds the bounded length")) {
    return "oversized_source_reference";
  }
  if (message.includes("reason code exceeds the bounded length")) {
    return "oversized_reason_code";
  }
  // Match before the generic "evidence" substring so blank/padded source
  // reference failures settle as terminal outbox reasons instead of
  // incomplete_evidence. Soft-seq: after tip oversized source_reference length
  // matcher (distinct "exceeds the bounded length" phrase) and ahead of tip
  // slug / correction / generic evidence; those messages do not contain
  // "non-blank and unpadded".
  if (message.includes("source reference must be non-blank and unpadded")) {
    return "invalid_source_reference_shape";
  }
  // Match before the generic "evidence" substring so source slug failures
  // settle as terminal outbox reasons instead of incomplete_evidence.
  // Soft-seq: ahead of tip waste-reason / length / generic evidence; those
  // messages do not contain this phrase. Hosted zz_* trigger sorts after tip
  // reject_* source guards so tip forge/allowlist messages still win first.
  if (message.includes("source must be a slug")) return "invalid_source_shape";
  // Match before the generic "evidence" substring so reason_code slug failures
  // settle as terminal outbox reasons instead of incomplete_evidence.
  // Soft-seq: after tip oversized reason_code length matcher (distinct phrase)
  // and ahead of tip waste-reason / generic evidence; those messages do not
  // contain this phrase.
  if (message.includes("reason code must be a slug")) {
    return "invalid_reason_code_shape";
  }
  // Match before the generic "evidence" substring so correction-reason failures
  // settle as terminal outbox reasons instead of incomplete_evidence.
  // Soft-seq: after tip reason-slug matcher (distinct "must be a slug" phrase)
  // and ahead of tip correction-note; those messages do not contain these
  // reason-code phrases.
  if (message.includes("correction events require a reason code")) {
    return "correction_requires_reason";
  }
  if (message.includes("correction reason code is not allowed")) {
    return "invalid_correction_reason";
  }
  // Match before the generic "evidence" substring so correction-note failures
  // settle as terminal outbox reasons instead of incomplete_evidence.
  // Soft-seq: after tip reason-slug / transfer / allowlist / correction-reason
  // matchers; those messages do not contain "correction events require a note".
  if (message.includes("correction events require a note")) return "correction_requires_note";
  // Match before the generic "evidence" substring so padded identity-key
  // failures settle as terminal outbox reasons instead of incomplete_evidence.
  // Soft-seq: after tip correction-note / source_reference shape matchers and
  // ahead of tip "is too long" length matchers; those messages do not contain
  // "non-blank and unpadded" for client_event_id / idempotency_key.
  if (message.includes("client event id must be non-blank and unpadded")) {
    return "invalid_client_event_id_shape";
  }
  if (message.includes("idempotency key must be non-blank and unpadded")) {
    return "invalid_idempotency_key_shape";
  }
  // Match before the generic "evidence" substring so other-reason note failures
  // settle as terminal outbox reasons instead of incomplete_evidence.
  // Soft-seq: after tip correction-note / identity-key shape matchers and ahead
  // of tip length / waste-reason / generic evidence; those messages do not
  // contain "reason other require a note".
  if (message.includes("waste events with reason other require a note")) {
    return "waste_other_requires_note";
  }
  if (message.includes("stockout events with reason other require a note")) {
    return "stockout_other_requires_note";
  }
  // Match before the generic "evidence" substring so actor-required failures
  // settle as terminal outbox reasons instead of incomplete_evidence.
  // Soft-seq: after tip other-reason note / identity-key / allowlist matchers
  // (distinct phrases) and ahead of tip length / waste-reason / generic
  // evidence; those messages do not contain "actor is required".
  if (message.includes("actor is required")) return "missing_actor_user_id";
  if (message.includes("canonical unit")) return "invalid_canonical_unit";
  if (message.includes("source is too long")) return "source_too_long";
  if (message.includes("client event id is too long")) return "client_event_id_too_long";
  if (message.includes("idempotency key is too long")) return "idempotency_key_too_long";
  if (message.includes("approved count session")) return "count_requires_session";
  // Match ahead of the generic future/past phrasing so count-specific and
  // broadened ledger clock guards stay distinct for operator-facing reasons.
  // `message` is already lowercased by inventoryEventRejectionFromRpcError.
  if (message.includes("physical count evidence cannot be effective in the future")) {
    return "future_dated_count";
  }
  if (message.includes("cannot be effective in the future")) {
    return "future_dated_event";
  }
  if (message.includes("more than 90 days") || message.includes("too far in the past")) {
    return "effective_at_too_old";
  }
  if (
    message.includes("cannot have a zero quantity") ||
    message.includes("zero quantity")
  ) {
    return "zero_quantity_not_allowed";
  }
  // Match before the generic "evidence" / "quantity" substrings so waste reason
  // failures settle as terminal outbox reasons instead of incomplete_evidence.
  if (message.includes("waste events require a reason code")) {
    return "waste_requires_reason";
  }
  if (message.includes("waste reason code is not allowed")) {
    return "invalid_waste_reason";
  }
  // Match before the generic "evidence" substring so stockout reason failures
  // settle as terminal outbox reasons instead of incomplete_evidence.
  // Soft-seq: after tip waste-reason matchers (distinct "waste events" /
  // "waste reason" phrases) and tip stockout-source matcher; those messages do
  // not contain these stockout-reason phrases.
  if (message.includes("stockout events require a reason code")) {
    return "stockout_requires_reason";
  }
  if (message.includes("stockout reason code is not allowed")) {
    return "invalid_stockout_reason";
  }
  // Ahead of the generic quantity matcher so magnitude and scale bounds stay
  // distinct from sign / null quantity failures.
  if (message.includes("quantity exceeds supported limits")) return "quantity_too_large";
  if (message.includes("quantity scale")) return "invalid_quantity_scale";
  if (message.includes("quantity")) return "invalid_quantity";
  // Hosted projection: "Inventory event would move on-hand outside supported limits".
  // Soft-seq from #383/#387: this message has no "quantity" substring, so it can
  // sit after tip magnitude/scale/generic quantity pins and still settle as a
  // terminal outbox reason. Event type distinguishes floor vs ceiling.
  if (message.includes("on-hand")) return onHandLimitRejectionReason(eventType);
  if (message.includes("event type")) return "unsupported_event_type";
  // Match before the generic "evidence" substring so unsupported correction
  // sources settle as terminal outbox reasons instead of incomplete_evidence.
  if (message.includes("correction source")) return "unsupported_correction_source";
  if (message.includes("evidence")) return "incomplete_evidence";
  return "invalid_inventory_event";
}

/**
 * Known terminal outbox / RPC rejection reasons that have operator-facing copy.
 * Unknown codes remain raw so new server reasons stay visible during rollout.
 */
export const INVENTORY_EVENT_REASON_MESSAGE_KEYS = {
  canonical_conversion_unverified: "inventory.ops.queue.reasonCode.canonical_conversion_unverified",
  future_dated_count: "inventory.ops.queue.reasonCode.future_dated_count",
  future_dated_event: "inventory.ops.queue.reasonCode.future_dated_event",
  insufficient_on_hand: "inventory.ops.queue.reasonCode.insufficient_on_hand",
  exceeds_on_hand_ceiling: "inventory.ops.queue.reasonCode.exceeds_on_hand_ceiling",
  on_hand_out_of_limits: "inventory.ops.queue.reasonCode.on_hand_out_of_limits",
  invalid_canonical_unit: "inventory.ops.queue.reasonCode.invalid_canonical_unit",
  invalid_quantity: "inventory.ops.queue.reasonCode.invalid_quantity",
  unsupported_event_type: "inventory.ops.queue.reasonCode.unsupported_event_type",
  incomplete_evidence: "inventory.ops.queue.reasonCode.incomplete_evidence",
  invalid_inventory_event: "inventory.ops.queue.reasonCode.invalid_inventory_event",
  idempotency_payload_mismatch: "inventory.ops.queue.reasonCode.idempotency_payload_mismatch",
  event_already_superseded: "inventory.ops.queue.reasonCode.event_already_superseded",
  inventory_item_not_found: "inventory.ops.queue.reasonCode.inventory_item_not_found",
  superseded_event_not_found: "inventory.ops.queue.reasonCode.superseded_event_not_found",
  network_retry: "inventory.ops.queue.reasonCode.network_retry",
  server_deduplicated: "inventory.ops.queue.reasonCode.server_deduplicated"
} as const;

export type InventoryEventReasonCode = keyof typeof INVENTORY_EVENT_REASON_MESSAGE_KEYS;

export function inventoryEventReasonMessageKey(
  reason: string
): (typeof INVENTORY_EVENT_REASON_MESSAGE_KEYS)[InventoryEventReasonCode] | null {
  if (Object.prototype.hasOwnProperty.call(INVENTORY_EVENT_REASON_MESSAGE_KEYS, reason)) {
    return INVENTORY_EVENT_REASON_MESSAGE_KEYS[reason as InventoryEventReasonCode];
  }
  return null;
}
