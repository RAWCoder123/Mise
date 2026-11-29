/**
 * Structural audit evidence for purchase-recommendation approval authority
 * when an approval evaluation time is already present.
 *
 * `public.purchase_recommendations.approval_authority` is nullable because
 * pending / dismissed / ordered / legacy approved rows legitimately leave it
 * null until a later approve UPDATE stamps structured authority together with
 * `approval_evaluated_at`. Soft table constraints only validate the jsonb
 * shape of `approval_authority` when the column is set; they do not require
 * `approval_authority` whenever evaluation-time evidence is already stamped.
 *
 * Hosted approve writers already stamp both fields together on UPDATE into
 * `status = 'approved'`. On current main, any INSERT that reaches the table
 * can still mint a non-null `approval_evaluated_at` with `approval_authority`
 * null on pending / approved / dismissed / ordered — an evaluation timestamp
 * that audit analysis cannot place onto structured authority evidence.
 *
 * Authenticated client DML is already revoked; service_role retains INSERT and
 * can still mint authority-less evaluation times directly. Recommendation
 * writers INSERT pending with both authority fields null, then stamp evidence
 * on the approve UPDATE.
 *
 * This tip fails closed on INSERT when `approval_evaluated_at` is non-null and
 * `approval_authority` is null. It does not restore a table-level NOT NULL /
 * time-implies-authority CHECK (that would expand beyond this INSERT-only tip
 * boundary), rewrite approve / send writers, or require authority when
 * approval_evaluated_at is still null. Orthogonal to tip stacks #1263–#1365,
 * including the companion approval_authority⇒approval_evaluated_at tip
 * (#1365) and the rejected approved-without-approval_authority tip (legacy
 * fixtures INSERT approved with null authority and remain allowed). Soft
 * contested merge: companion #1365 only.
 */

function hasApprovalAuthority(
  value: Record<string, unknown> | object | string | null | undefined
): boolean {
  if (value == null) {
    return false;
  }
  if (typeof value === "string") {
    return Boolean(value.trim());
  }
  return typeof value === "object";
}

function hasEvaluatedAt(value: string | Date | null | undefined): boolean {
  return value instanceof Date || (typeof value === "string" && Boolean(value.trim()));
}

/**
 * Domain rejection reason for missing approval-authority attribution when an
 * approval evaluation time is already present on a purchase recommendation
 * insert. Returns null when approval_evaluated_at is absent, or when a
 * non-empty approval_authority value is present.
 */
export function validatePurchaseRecommendationApprovalAuthorityEvidence(input: {
  status?: string | null;
  approvalAuthority?: Record<string, unknown> | object | string | null;
  approvalEvaluatedAt?: string | Date | null;
}): string | null {
  if (!hasEvaluatedAt(input.approvalEvaluatedAt)) {
    return null;
  }
  if (!hasApprovalAuthority(input.approvalAuthority)) {
    return "missing_approval_authority";
  }
  return null;
}
