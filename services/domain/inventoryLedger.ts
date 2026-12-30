import { validateActorUserIdEvidence } from "./inventoryActorUserIdEvidence";
import { validateCorrectionEvidence } from "./inventoryCorrectionEvidence";
import { COUNT_CLOCK_SKEW_TOLERANCE_MS, isTemporallyValidCount } from "./inventoryCountAuthority";
import { validateCorrectionReasonEvidence } from "./inventoryCorrectionReasonEvidence";
import {
  validateClientEventIdEvidence,
  validateIdempotencyKeyEvidence
} from "./inventoryIdentityKeyEvidence";
import { validateOtherReasonNoteEvidence } from "./inventoryOtherReasonNoteEvidence";
import { validateReasonCodeSlugEvidence } from "./inventoryReasonCodeSlugEvidence";
import { validateSourceReferenceEvidence } from "./inventorySourceReferenceEvidence";
import { validateSourceSlugEvidence } from "./inventorySourceSlugEvidence";
import { validateTransferLocationEvidence } from "./inventoryTransferLocationEvidence";
import { validateTransferQuantityMovedEvidence } from "./inventoryTransferQuantityMovedEvidence";
import { validateTransferReasonEvidence } from "./inventoryTransferReasonEvidence";
import type { CanonicalOperationalUnit } from "./operationalMapping";
import {
  INVENTORY_EVENT_CLIENT_EVENT_ID_MAX_CHARACTERS,
  INVENTORY_EVENT_EFFECTIVE_AT_MAX_LOOKBACK_MS,
  INVENTORY_EVENT_IDEMPOTENCY_KEY_MAX_CHARACTERS,
  INVENTORY_EVENT_QUANTITY_MAX,
  INVENTORY_EVENT_SOURCE_MAX_CHARACTERS,
  LEDGER_QUANTITY_MAX_SCALE
} from "./securityLimits";
import { validateStockoutEvidence } from "./stockoutReasonCodes";
import { validateWasteEvidence } from "./wasteReasonCodes";

export type InventoryEventType =
  | "receipt"
  | "count"
  | "waste"
  | "stockout"
  | "usage"
  | "adjustment"
  | "transfer"
  | "correction";

export interface InventoryEvent {
  id: string;
  sequence: number;
  restaurantId: string;
  inventoryItemId: string;
  eventType: InventoryEventType;
  quantity: number;
  canonicalUnit: CanonicalOperationalUnit;
  effectiveAt: string;
  recordedAt: string;
  actorUserId: string | null;
  source: string;
  sourceReference: string | null;
  reasonCode: string | null;
  clientEventId: string;
  idempotencyKey: string;
  supersedesEventId: string | null;
  metadata: Readonly<Record<string, unknown>>;
  /**
   * Whether this row moved the on-hand projection. False when it was retained in
   * history but fell at or before the item's authoritative count boundary. Absent on
   * legacy rows, which are read as applied — the fail-closed interpretation.
   */
  projectionApplied?: boolean;
}

export type InventoryEventInput = Omit<
  InventoryEvent,
  "id" | "sequence" | "recordedAt" | "actorUserId" | "projectionApplied"
>;

export type InventoryEventAcceptance =
  | { status: "accepted"; event: InventoryEvent }
  | { status: "duplicate"; event: InventoryEvent }
  | { status: "conflict"; reason: string; existingEvent: InventoryEvent | null }
  | { status: "rejected"; reason: string };

export interface InventoryProjection {
  restaurantId: string;
  inventoryItemId: string;
  canonicalUnit: CanonicalOperationalUnit | null;
  quantity: number;
  lastSequence: number;
  conflicts: string[];
}

export function acceptInventoryEvent(input: {
  existingEvents: readonly InventoryEvent[];
  candidate: InventoryEventInput;
  authority: { id: string; actorUserId: string | null; recordedAt: string };
}): InventoryEventAcceptance {
  // Insert-time actor attribution is required; anonymization may null later.
  const actorEvidence = validateActorUserIdEvidence({
    actorUserId: input.authority.actorUserId
  });
  if (actorEvidence) return { status: "rejected", reason: actorEvidence };

  const invalidReason = validateEventInput(input.candidate, input.authority.recordedAt);
  if (invalidReason) return { status: "rejected", reason: invalidReason };

  const sameClientEvent = input.existingEvents.find(
    (event) =>
      event.restaurantId === input.candidate.restaurantId &&
      event.clientEventId === input.candidate.clientEventId
  );
  const sameIdempotencyKey = input.existingEvents.find(
    (event) =>
      event.restaurantId === input.candidate.restaurantId &&
      event.idempotencyKey === input.candidate.idempotencyKey
  );
  const existing = sameClientEvent ?? sameIdempotencyKey;
  if (existing) {
    return sameEventPayload(existing, input.candidate)
      ? { status: "duplicate", event: existing }
      : { status: "conflict", reason: "idempotency_payload_mismatch", existingEvent: existing };
  }

  if (input.candidate.supersedesEventId) {
    if (input.candidate.eventType !== "correction") {
      return { status: "rejected", reason: "only_corrections_can_supersede" };
    }
    const superseded = input.existingEvents.find(
      (event) => event.id === input.candidate.supersedesEventId
    );
    if (
      !superseded ||
      superseded.restaurantId !== input.candidate.restaurantId ||
      superseded.inventoryItemId !== input.candidate.inventoryItemId
    ) {
      return { status: "conflict", reason: "superseded_event_not_found", existingEvent: null };
    }
    if (
      input.existingEvents.some(
        (event) =>
          event.restaurantId === input.candidate.restaurantId &&
          event.supersedesEventId === input.candidate.supersedesEventId
      )
    ) {
      return { status: "conflict", reason: "event_already_superseded", existingEvent: superseded };
    }
  }

  const maximumSequence = input.existingEvents.reduce(
    (maximum, event) => Math.max(maximum, event.sequence),
    0
  );
  return {
    status: "accepted",
    event: {
      ...input.candidate,
      id: input.authority.id,
      sequence: maximumSequence + 1,
      actorUserId: input.authority.actorUserId,
      recordedAt: input.authority.recordedAt
    }
  };
}

export function projectInventoryEvents(
  restaurantId: string,
  inventoryItemId: string,
  events: readonly InventoryEvent[]
): InventoryProjection {
  const scoped = events
    .filter(
      (event) =>
        event.restaurantId === restaurantId && event.inventoryItemId === inventoryItemId
    )
    .sort((left, right) => left.sequence - right.sequence);
  let quantity = 0;
  let canonicalUnit: CanonicalOperationalUnit | null = null;
  const conflicts: string[] = [];

  for (const event of scoped) {
    if (canonicalUnit && canonicalUnit !== event.canonicalUnit) {
      conflicts.push(`unit_mismatch:${event.id}`);
      continue;
    }
    canonicalUnit = event.canonicalUnit;
    if (event.eventType === "count") {
      quantity = event.quantity;
    } else if (event.eventType === "stockout") {
      quantity = 0;
    } else if (event.eventType === "receipt") {
      quantity += event.quantity;
    } else if (event.eventType === "waste" || event.eventType === "usage") {
      quantity -= event.quantity;
    } else {
      quantity += event.quantity;
    }
  }

  return {
    restaurantId,
    inventoryItemId,
    canonicalUnit,
    quantity,
    lastSequence: scoped.at(-1)?.sequence ?? 0,
    conflicts
  };
}

/** Hosted count-session approval stamps this exact source on ledger count rows. */
export const INVENTORY_COUNT_SESSION_SOURCE = "approve_count_session" as const;

/** Ad-hoc Log Delivery / inventory receive stamps this exact source. */
export const OPERATOR_RECEIPT_SOURCE = "operator_receipt" as const;

/** Order-path Mark received / record_supplier_delivery stamps this exact source. */
export const SUPPLIER_DELIVERY_RECEIPT_SOURCE = "supplier_delivery" as const;

/** Waste/receipt correction writers (#345/#350) stamp this exact source. */
export const OPERATOR_CORRECTION_SOURCE = "operator_correction" as const;

/** Station transfer RPC (`transfer_inventory`, PR #1100) stamps this exact source. */
export const TRANSFER_INVENTORY_SOURCE = "transfer_inventory" as const;

/** Ad-hoc inventory waste / Waste record stamps this exact source. */
export const OPERATOR_WASTE_SOURCE = "operator_waste" as const;

/** Ad-hoc inventory stockout / Mark stockout stamps this exact source. */
export const OPERATOR_STOCKOUT_SOURCE = "operator_stockout" as const;

/** Manager inventory usage / Record usage stamps this exact source. */
export const OPERATOR_USAGE_SOURCE = "operator_usage" as const;

/** Manager inventory adjustment / Record adjustment stamps this exact source. */
export const OPERATOR_ADJUSTMENT_SOURCE = "operator_adjustment" as const;

/** Matches inventory_events_metadata_bound_check / reject_oversized trigger. */
export const INVENTORY_EVENT_METADATA_MAX_BYTES = 8192;
/** Matches inventory_events_source_reference_bound_check and operator validation. */
export const INVENTORY_EVENT_SOURCE_REFERENCE_MAX_LENGTH = 200;
/** Matches inventory_events_reason_code_bound_check and operator validation. */
export const INVENTORY_EVENT_REASON_CODE_MAX_LENGTH = 80;

const ALLOWED_RECEIPT_SOURCES = new Set<string>([
  OPERATOR_RECEIPT_SOURCE,
  SUPPLIER_DELIVERY_RECEIPT_SOURCE
]);

const ALLOWED_CORRECTION_SOURCES = new Set<string>([OPERATOR_CORRECTION_SOURCE]);

const ALLOWED_TRANSFER_SOURCES = new Set<string>([TRANSFER_INVENTORY_SOURCE]);

const ALLOWED_WASTE_SOURCES = new Set<string>([OPERATOR_WASTE_SOURCE]);

const ALLOWED_STOCKOUT_SOURCES = new Set<string>([OPERATOR_STOCKOUT_SOURCE]);

const ALLOWED_USAGE_SOURCES = new Set<string>([OPERATOR_USAGE_SOURCE]);

const ALLOWED_ADJUSTMENT_SOURCES = new Set<string>([OPERATOR_ADJUSTMENT_SOURCE]);

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isUuid(value: string | null | undefined) {
  return typeof value === "string" && UUID_PATTERN.test(value.trim());
}

function validateEventInput(input: InventoryEventInput, recordedAt: string) {
  if (!input.restaurantId.trim() || !input.inventoryItemId.trim()) return "missing_scope";
  if (!input.clientEventId.trim() || !input.idempotencyKey.trim()) return "missing_idempotency";
  // Identity keys must already be trimmed (matches DB tip). Blankness stays
  // with missing_idempotency above; padding invents a parallel unique identity.
  // Soft-seq: after missing_idempotency and before tip forged-mise / length /
  // allowlist / slug guards so padded keys settle distinctly from *_too_long.
  const clientEventIdEvidence = validateClientEventIdEvidence({
    clientEventId: input.clientEventId
  });
  if (clientEventIdEvidence) return clientEventIdEvidence;
  const idempotencyKeyEvidence = validateIdempotencyKeyEvidence({
    idempotencyKey: input.idempotencyKey
  });
  if (idempotencyKeyEvidence) return idempotencyKeyEvidence;
  if (!input.source.trim()) return "missing_source";
  // Activity historically treated source like 'mise%' as actor_type=mise. No production
  // inventory writer stamps that prefix; reject it so a manager JWT cannot move on-hand
  // under forged Mise attribution. Hosted fixture seeds may still use mise-* labels when
  // auth.uid() is null; the BEFORE INSERT trigger mirrors this authenticated-only rule.
  // Evaluated before tip length/allowlist/slug guards so forged mise* settles distinctly.
  if (input.source.trim().toLowerCase().startsWith("mise")) {
    return "forged_mise_attribution_source";
  }
  // Privileged count-session provenance. Only audited session approval may stamp
  // approve_count_session, and only on count rows. A manager JWT minting that
  // label on receipt/waste/usage/adjustment/transfer/stockout/correction would
  // move on-hand while Activity shows "via approve_count_session". Demo and
  // service_role session approval still accept count + this source; the hosted
  // BEFORE INSERT trigger rejects the label whenever auth.uid() is present.
  // Evaluated before tip length/allowlist/slug guards so forged count-session
  // provenance settles distinctly from unsupported_*_source / invalid_source_shape.
  if (
    input.source.trim().toLowerCase() === INVENTORY_COUNT_SESSION_SOURCE &&
    input.eventType !== "count"
  ) {
    return "forged_approve_count_session_source";
  }
  // Mirror inventory_events CHECKs: length(trim(...)) between 1 and N.
  // Never truncate identity fields — that would forge a different idempotency key.
  if (input.source.trim().length > INVENTORY_EVENT_SOURCE_MAX_CHARACTERS) {
    return "source_too_long";
  }
  if (input.clientEventId.trim().length > INVENTORY_EVENT_CLIENT_EVENT_ID_MAX_CHARACTERS) {
    return "client_event_id_too_long";
  }
  if (input.idempotencyKey.trim().length > INVENTORY_EVENT_IDEMPOTENCY_KEY_MAX_CHARACTERS) {
    return "idempotency_key_too_long";
  }
  // Operator write-path labels are always `operator_${eventType}` (see
  // requireInventoryOperation). A manager JWT minting operator_receipt on waste
  // (or any other mismatch / case variant) would still move on-hand while
  // Activity and history classify the wrong operation provenance.
  // Evaluated before tip receipt/correction allowlists and the slug shape gate so
  // cross-typed / case-variant operator_* labels settle as mismatched_operator_source.
  const trimmedSource = input.source.trim();
  if (
    trimmedSource.toLowerCase().startsWith("operator_") &&
    trimmedSource !== `operator_${input.eventType}`
  ) {
    return "mismatched_operator_source";
  }
  // Receipts may only claim the two production write-path labels. Arbitrary
  // sources dodge double-count guards that key on operator_receipt, forge
  // delivery-history badges, and still move on-hand. Exact trim match keeps
  // case variants from bypassing supplier_delivery provenance checks.
  if (input.eventType === "receipt" && !ALLOWED_RECEIPT_SOURCES.has(input.source.trim())) {
    return "unsupported_receipt_source";
  }
  // Correction may only claim the production write-path label. Arbitrary sources still
  // move on-hand under today's projection and forge Activity / history provenance.
  if (input.eventType === "correction" && !ALLOWED_CORRECTION_SOURCES.has(input.source.trim())) {
    return "unsupported_correction_source";
  }
  // Transfer may only claim the production write-path label. Arbitrary sources still
  // move on-hand under today's projection and forge Activity / history provenance.
  // Exact trim match keeps case variants from bypassing the hosted allowlist.
  // Evaluated after tip mismatched-operator + receipt/correction allowlists so
  // cross-typed operator_* forgeries settle as mismatched_operator_source first.
  if (input.eventType === "transfer" && !ALLOWED_TRANSFER_SOURCES.has(input.source.trim())) {
    return "unsupported_transfer_source";
  }
  // Waste may only claim the production write-path label. Arbitrary sources still
  // move on-hand and enter waste analysis / Activity under forged provenance.
  // Exact trim match keeps case variants from bypassing the hosted allowlist.
  // Evaluated after tip mismatched-operator + receipt/correction/transfer
  // allowlists so Operator_Waste / cross-typed operator_* settle as
  // mismatched_operator_source first; non-operator forgeries still hit this
  // allowlist.
  if (input.eventType === "waste" && !ALLOWED_WASTE_SOURCES.has(input.source.trim())) {
    return "unsupported_waste_source";
  }
  // Stockout may only claim the production write-path label. Arbitrary sources still
  // zero on-hand and raise inventory-risk Activity under forged provenance.
  // Exact trim match keeps case variants from bypassing the hosted allowlist.
  // Evaluated after tip mismatched-operator + receipt/correction/transfer/waste
  // allowlists so Operator_Stockout / cross-typed operator_* settle as
  // mismatched_operator_source first; non-operator forgeries still hit this
  // allowlist.
  if (input.eventType === "stockout" && !ALLOWED_STOCKOUT_SOURCES.has(input.source.trim())) {
    return "unsupported_stockout_source";
  }
  // Usage may only claim the production write-path label. Arbitrary sources still
  // decrease on-hand and enter Activity under forged provenance. Exact trim match
  // keeps case variants from bypassing the hosted allowlist.
  // Evaluated after tip mismatched-operator + receipt/correction/transfer/waste/
  // stockout allowlists so Operator_Usage / cross-typed operator_* settle as
  // mismatched_operator_source first; non-operator forgeries still hit this
  // allowlist.
  if (input.eventType === "usage" && !ALLOWED_USAGE_SOURCES.has(input.source.trim())) {
    return "unsupported_usage_source";
  }
  // Adjustment may only claim the production write-path label. Arbitrary sources still
  // move on-hand and enter Activity under forged provenance. Exact trim match
  // keeps case variants from bypassing the hosted allowlist.
  // Evaluated after tip mismatched-operator + receipt/correction/transfer/waste/
  // stockout/usage allowlists so Operator_Adjustment / cross-typed operator_* settle as
  // mismatched_operator_source first; non-operator forgeries still hit this
  // allowlist.
  if (input.eventType === "adjustment" && !ALLOWED_ADJUSTMENT_SOURCES.has(input.source.trim())) {
    return "unsupported_adjustment_source";
  }
  // Soft-seq: source must be a comparable lowercase snake slug (matches DB tip).
  // Evaluated after tip forged-mise / approve_count_session / length / mismatched-
  // operator / receipt/correction/transfer/waste/stockout/usage/adjustment allowlists
  // so those tip settles stay distinct for mixed-case and cross-typed fixtures. Hosted
  // trigger is named zz_* so it also sorts after tip reject_* source guards.
  const sourceSlugEvidence = validateSourceSlugEvidence({ source: input.source });
  if (sourceSlugEvidence) return sourceSlugEvidence;
  if (!Number.isFinite(new Date(input.effectiveAt).getTime())) return "invalid_effective_at";
  // Physical counts may only enter the ledger from audited session approval.
  // Mirrors private.enforce_inventory_count_session_source.
  if (
    input.eventType === "count" &&
    input.source.trim() !== INVENTORY_COUNT_SESSION_SOURCE
  ) {
    return "count_requires_session";
  }
  // Ledger events observe the present (or the recent past). Future-dating would
  // project into on-hand immediately when after the count boundary. Mirrors the
  // reject_future_dated_inventory_event database trigger (shared 2-minute skew).
  if (!isTemporallyValidCount(input.effectiveAt, recordedAt, COUNT_CLOCK_SKEW_TOLERANCE_MS)) {
    return input.eventType === "count" ? "future_dated_count" : "future_dated_event";
  }
  // Far-past effective_at values (epoch bugs, absurd backdating) scramble ledger
  // ordering and projections. Mirrors reject_far_past_inventory_event (90 days).
  if (isFarPastEffectiveAt(input.effectiveAt, recordedAt)) {
    return "effective_at_too_old";
  }
  if (!Number.isFinite(input.quantity)) return "invalid_quantity";
  if (
    (input.eventType === "receipt" ||
      input.eventType === "count" ||
      input.eventType === "waste" ||
      input.eventType === "usage") &&
    input.quantity < 0
  ) {
    return "invalid_quantity";
  }
  if (Math.abs(input.quantity) > INVENTORY_EVENT_QUANTITY_MAX) {
    return "quantity_too_large";
  }
  // Mirror private.reject_oversized_inventory_event_quantity_scale / scale(quantity) <= 6.
  // Never round dust into a different quantity — reject so idempotency stays exact.
  if (fractionalScale(input.quantity) > LEDGER_QUANTITY_MAX_SCALE) {
    return "invalid_quantity_scale";
  }
  if (input.eventType === "stockout" && input.quantity !== 0) return "invalid_stockout_quantity";
  // Count may observe zero on hand; stockout is always an explicit zero.
  // Station transfers keep restaurant on-hand unchanged and therefore use
  // quantity 0 (see private.enforce_transfer_event_invariants). Every other
  // ledger type must move inventory — mirrors
  // private.reject_zero_quantity_inventory_event.
  if (
    input.eventType !== "count" &&
    input.eventType !== "stockout" &&
    input.eventType !== "transfer" &&
    input.quantity === 0
  ) {
    return "zero_quantity_not_allowed";
  }
  // Mirror hosted reject_oversized_inventory_event_evidence so offline/outbox
  // paths settle oversized evidence as terminal rejects instead of retrying.
  // Evaluated after tip quantity guards and before tip transfer/waste/supplier
  // evidence so oversized metadata / reason / reference settle distinctly from
  // transfer_requires_locations, invalid_waste_reason, and
  // invalid_supplier_delivery_reference.
  if (
    input.sourceReference != null &&
    input.sourceReference.length > INVENTORY_EVENT_SOURCE_REFERENCE_MAX_LENGTH
  ) {
    return "oversized_source_reference";
  }
  if (
    input.reasonCode != null &&
    input.reasonCode.length > INVENTORY_EVENT_REASON_CODE_MAX_LENGTH
  ) {
    return "oversized_reason_code";
  }
  if (jsonPayloadByteLength(input.metadata) > INVENTORY_EVENT_METADATA_MAX_BYTES) {
    return "oversized_metadata";
  }
  // Present source_reference must be trimmed non-empty (matches DB tip). Soft-seq:
  // after tip oversized length so length>200 still settles oversized_source_reference;
  // before tip transfer/waste/supplier guards so blank/padded settle as
  // invalid_source_reference_shape instead of invalid_supplier_delivery_reference.
  const sourceReferenceEvidence = validateSourceReferenceEvidence({
    sourceReference: input.sourceReference
  });
  if (sourceReferenceEvidence) return sourceReferenceEvidence;
  // Station-transfer provenance requires distinct UUID from/to location ids in metadata.
  // Evaluated after clock/quantity guards so tip rejection order for future-dated,
  // far-past, and zero-quantity non-transfer events stays stable.
  const transferLocationEvidence = validateTransferLocationEvidence({
    eventType: input.eventType,
    metadata: input.metadata
  });
  if (transferLocationEvidence) return transferLocationEvidence;
  // Station-transfer provenance requires a positive metadata.quantity_moved.
  // Evaluated after tip transfer-location evidence so location-gap fixtures keep
  // settling as transfer_requires_locations / invalid_transfer_locations before
  // this movable-amount guard.
  const transferQuantityMovedEvidence = validateTransferQuantityMovedEvidence({
    eventType: input.eventType,
    metadata: input.metadata
  });
  if (transferQuantityMovedEvidence) return transferQuantityMovedEvidence;
  // Transfers rewrite on-hand under current projection unless quantity is zero;
  // require an allowlisted reason so station-transfer provenance stays comparable.
  // Soft-seq: after tip transfer-location + quantity_moved so those tip settles
  // stay distinct for missing locations / quantity_moved; before tip waste /
  // reason-slug so transfer_requires_reason / invalid_transfer_reason win for
  // transfer fixtures ahead of invalid_waste_reason / invalid_reason_code_shape.
  const transferReasonEvidence = validateTransferReasonEvidence({
    eventType: input.eventType,
    reasonCode: input.reasonCode
  });
  if (transferReasonEvidence) return transferReasonEvidence;
  // Waste rewrites on-hand; require an allowlisted reason so analysis stays
  // comparable. Evaluated after clock/quantity guards so tip rejection order
  // for future-dated, far-past, and zero-quantity waste stays stable.
  const wasteEvidenceReason = validateWasteEvidence({
    eventType: input.eventType,
    reasonCode: input.reasonCode
  });
  if (wasteEvidenceReason) return wasteEvidenceReason;
  // Stockout rewrites on-hand to zero; require an allowlisted reason so coverage
  // learning stays comparable. Soft-seq: after tip waste allowlist and before tip
  // reason-slug / other-reason note so missing/forged stockout reasons settle as
  // stockout_requires_reason / invalid_stockout_reason, while stockout `other`
  // without a note still settles as stockout_other_requires_note on tip #1861.
  const stockoutEvidenceReason = validateStockoutEvidence({
    eventType: input.eventType,
    reasonCode: input.reasonCode
  });
  if (stockoutEvidenceReason) return stockoutEvidenceReason;
  // Soft-seq: when present, reason_code must be a comparable lowercase snake slug
  // (matches DB tip). Evaluated after tip oversized length + waste allowlist so
  // those tip settles stay distinct for length>80 and non-allowlisted waste
  // fixtures. Non-waste free-form / mixed-case / punctuated reasons still fail
  // closed here.
  const reasonCodeSlugEvidence = validateReasonCodeSlugEvidence({
    reasonCode: input.reasonCode
  });
  if (reasonCodeSlugEvidence) return reasonCodeSlugEvidence;
  // Privileged order-path provenance. Freeform source=supplier_delivery without a
  // UUID delivery id would suppress Activity and falsify receive history. Existence
  // of the same-tenant delivery row is enforced by the hosted trigger and demo path.
  // Evaluated after tip receipt-source allowlist + clock/quantity/waste guards.
  if (
    input.eventType === "receipt" &&
    input.source.trim() === SUPPLIER_DELIVERY_RECEIPT_SOURCE &&
    !isUuid(input.sourceReference)
  ) {
    return "invalid_supplier_delivery_reference";
  }
  // Corrections rewrite on-hand; require an allowlisted reason so provenance stays
  // comparable. Soft-seq: after tip reason-slug + supplier-delivery guards so tip
  // invalid_reason_code_shape / invalid_supplier_delivery_reference still win for
  // mixed-case and order-path fixtures; before tip correction-note so note-less
  // allowlisted reasons still settle as correction_requires_note on tip #1857.
  const correctionReasonEvidence = validateCorrectionReasonEvidence({
    eventType: input.eventType,
    reasonCode: input.reasonCode
  });
  if (correctionReasonEvidence) return correctionReasonEvidence;
  // Corrections are audited repairs. Product writers (#345/#350) stamp a required
  // operator note; reject note-less corrections so on-hand moves stay explainable.
  // Soft-seq: after tip clock/quantity/bounds/transfer/waste/reason/supplier guards
  // and this correction-reason allowlist so tip rejection order for future-dated,
  // far-past, zero-quantity, oversized, unsupported-source, and missing-reason
  // correction fixtures stays stable without note stamps.
  const correctionEvidenceReason = validateCorrectionEvidence({
    eventType: input.eventType,
    metadata: input.metadata
  });
  if (correctionEvidenceReason) return correctionEvidenceReason;
  // Catch-all waste/stockout reason `other` is not comparable without a free-text
  // note. Soft-seq: after tip waste allowlist + reason-slug + correction-note so
  // tip waste_requires_reason / invalid_waste_reason / stockout_requires_reason /
  // invalid_stockout_reason / invalid_reason_code_shape / correction_requires_note
  // still win; named waste/stockout reasons stay note-optional.
  const otherReasonNoteEvidence = validateOtherReasonNoteEvidence({
    eventType: input.eventType,
    reasonCode: input.reasonCode,
    metadata: input.metadata
  });
  if (otherReasonNoteEvidence) return otherReasonNoteEvidence;
  return null;
}

function isFarPastEffectiveAt(
  effectiveAt: string,
  recordedAt: string,
  maxLookbackMs: number = INVENTORY_EVENT_EFFECTIVE_AT_MAX_LOOKBACK_MS
) {
  const effectiveMs = Date.parse(effectiveAt);
  const recordedMs = Date.parse(recordedAt);
  if (!Number.isFinite(effectiveMs) || !Number.isFinite(recordedMs)) return true;
  return effectiveMs < recordedMs - maxLookbackMs;
}

/**
 * Returns the number of significant decimal places in a finite number.
 *
 * Uses the shortest decimal representation (String(value)) so ordinary operator
 * and rounded canonical quantities are measured as entered. Not a substitute for
 * full IEEE-754 analysis of arbitrary intermediate arithmetic — callers should
 * round intentional conversions (e.g. to 6 places) before acceptance.
 */
export function fractionalScale(value: number): number {
  if (!Number.isFinite(value) || value === 0) return 0;
  const str = String(Math.abs(value));
  if (str.includes("e") || str.includes("E")) {
    const match = /^(-?\d+(?:\.\d+)?)[eE]([+-]?\d+)$/.exec(str);
    if (!match) return Number.POSITIVE_INFINITY;
    const mantissa = match[1] ?? "0";
    const exponent = Number(match[2] ?? "0");
    if (!Number.isFinite(exponent)) return Number.POSITIVE_INFINITY;
    if (exponent >= 0) return 0;
    const mantissaDecimals = mantissa.includes(".")
      ? (mantissa.split(".")[1] ?? "").length
      : 0;
    return Math.abs(exponent) + mantissaDecimals;
  }
  const dot = str.indexOf(".");
  return dot === -1 ? 0 : str.length - dot - 1;
}

function jsonPayloadByteLength(value: Readonly<Record<string, unknown>> | null | undefined) {
  const text = JSON.stringify(value ?? {});
  if (typeof TextEncoder !== "undefined") {
    return new TextEncoder().encode(text).length;
  }
  return Buffer.byteLength(text, "utf8");
}

function sameEventPayload(event: InventoryEvent, candidate: InventoryEventInput) {
  return (
    event.restaurantId === candidate.restaurantId &&
    event.inventoryItemId === candidate.inventoryItemId &&
    event.eventType === candidate.eventType &&
    event.quantity === candidate.quantity &&
    event.canonicalUnit === candidate.canonicalUnit &&
    event.effectiveAt === candidate.effectiveAt &&
    event.source === candidate.source &&
    event.sourceReference === candidate.sourceReference &&
    event.reasonCode === candidate.reasonCode &&
    event.clientEventId === candidate.clientEventId &&
    event.idempotencyKey === candidate.idempotencyKey &&
    event.supersedesEventId === candidate.supersedesEventId &&
    JSON.stringify(event.metadata) === JSON.stringify(candidate.metadata)
  );
}
