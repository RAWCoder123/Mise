/**
 * Structural audit evidence for supplier-order send times when the matching
 * sender actor is already present.
 *
 * Soft status tips (#1318 / #1319) already require `sent_by_user_id` /
 * `sent_at` when status is `sent` or `completed`. They do not require
 * `sent_at` whenever `sent_by_user_id` is already stamped. Hosted mark-sent
 * writers stamp actor and time together via UPDATE, but any INSERT that
 * reaches the table can still mint `sent_by_user_id` with a null `sent_at` —
 * including on `draft` rows where the status tips never demand a send
 * timestamp. That leaves an attributed send stamp that Activity / audit
 * analysis cannot place onto a time.
 *
 * This tip fails closed on INSERT when `sent_by_user_id` is set and
 * `sent_at` is null. It does not restore a table-level actor-implies-time
 * CHECK (that would expand beyond this INSERT-only tip boundary), rewrite
 * any supplier-order writer, or require times when `sent_by_user_id` is
 * still null. Dual of the status⇒actor / status⇒time tips (#1318 / #1319)
 * and companion dual of the time⇒actor tip (#1371 / soft-seq #1918). Soft
 * contested merge: those terminal fixtures already stamp matching times.
 * With both pairing tips on the stack, dual leave-alone soft-nulls become
 * tip-coexistence fail expectations. Orthogonal to tip stacks #1263–#1369.
 */

function hasActor(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

function hasTime(value: string | Date | null | undefined): boolean {
  return value instanceof Date || (typeof value === "string" && Boolean(value.trim()));
}

/**
 * Domain rejection reason for missing send time when the matching sender is
 * already present on a supplier-order insert. Returns null when the stamped
 * actor has a matching non-empty timestamp, or when no sender actor is set.
 */
export function validateSupplierOrderSentByTimeEvidence(input: {
  sentByUserId?: string | null;
  sentAt?: string | Date | null;
}): string | null {
  if (hasActor(input.sentByUserId) && !hasTime(input.sentAt)) {
    return "missing_sent_at";
  }
  return null;
}
