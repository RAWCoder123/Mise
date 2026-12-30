/**
 * Structural audit evidence for supplier-order sender actors when the matching
 * send timestamp is already present.
 *
 * Soft status tips (#1318 / #1319) already require `sent_by_user_id` /
 * `sent_at` when status is `sent` or `completed`. They do not require
 * `sent_by_user_id` whenever `sent_at` is already stamped. Hosted mark-sent
 * writers stamp actor and time together via UPDATE, but any INSERT that
 * reaches the table can still mint `sent_at` with a null `sent_by_user_id` —
 * including on `draft` rows where the status tips never demand a sender.
 * That leaves a send timestamp that Activity / audit analysis cannot place
 * onto an attributable actor.
 *
 * This tip fails closed on INSERT when `sent_at` is set and
 * `sent_by_user_id` is null. It does not restore a table-level
 * time-implies-actor CHECK (that would expand beyond this INSERT-only tip
 * boundary), rewrite any supplier-order writer, or require actors when
 * `sent_at` is still null. Dual of the status⇒actor / status⇒time tips
 * (#1318 / #1319) and companion dual of the actor⇒time tip (#1370 /
 * soft-seq ready-cut). Soft contested merge: those terminal fixtures
 * already stamp matching times. With both pairing tips on the stack, dual
 * leave-alone soft-nulls become tip-coexistence fail expectations.
 * Orthogonal to tip stacks #1263–#1370.
 */

function hasActor(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

function hasTime(value: string | Date | null | undefined): boolean {
  return value instanceof Date || (typeof value === "string" && Boolean(value.trim()));
}

/**
 * Domain rejection reason for missing sender actor when the matching send
 * timestamp is already present on a supplier-order insert. Returns null when
 * the stamped time has a matching non-empty actor, or when no send time is
 * set.
 */
export function validateSupplierOrderSentAtActorEvidence(input: {
  sentByUserId?: string | null;
  sentAt?: string | Date | null;
}): string | null {
  if (hasTime(input.sentAt) && !hasActor(input.sentByUserId)) {
    return "missing_sent_by_user_id";
  }
  return null;
}
