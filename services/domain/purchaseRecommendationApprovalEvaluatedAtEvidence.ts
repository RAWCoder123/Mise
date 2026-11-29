/**
 * Structural audit evidence for purchase-recommendation approval evaluation
 * time when structured approval authority is already present.
 *
 * `public.purchase_recommendations.approval_evaluated_at` is nullable because
 * pending / dismissed / ordered / legacy approved rows legitimately leave it
 * null until a later approve UPDATE stamps evaluation time together with
 * `approval_authority`. Soft table constraints only validate the jsonb shape
 * of `approval_authority` when the column is set; they do not require
 * `approval_evaluated_at` whenever authority evidence is already stamped.
 *
 * Hosted approve writers already stamp both fields together on UPDATE into
 * `status = 'approved'`. On current main, any INSERT that reaches the table
 * can still mint a non-null `approval_authority` with `approval_evaluated_at`
 * null on pending / approved / dismissed / ordered — authority evidence that
 * audit analysis cannot place onto an evaluation time.
 *
 * Authenticated client DML is already revoked; service_role retains INSERT and
 * can still mint timeless approval authority directly. Recommendation writers
 * INSERT pending with both authority fields null, then stamp evidence on the
 * approve UPDATE.
 *
 * This tip fails closed on INSERT when `approval_authority` is non-null and
 * `approval_evaluated_at` is null. It does not restore a table-level NOT NULL /
 * authority-implies-time CHECK (that would expand beyond this INSERT-only tip
 * boundary), rewrite approve / send writers, or require evaluation time when
 * approval_authority is still null. Orthogonal to tip stacks #1263–#1364,
 * including ordered supplier_order_id (#1363) and the rejected
 * approved-without-approval_authority tip (legacy fixtures INSERT approved
 * with null authority). Soft contested merge: none.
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
 * Domain rejection reason for missing approval-evaluation-time attribution
 * when structured approval authority is already present on a purchase
 * recommendation insert. Returns null when approval_authority is absent, or
 * when a non-empty approval_evaluated_at value is present.
 */
export function validatePurchaseRecommendationApprovalEvaluatedAtEvidence(input: {
  status?: string | null;
  approvalAuthority?: Record<string, unknown> | object | string | null;
  approvalEvaluatedAt?: string | Date | null;
}): string | null {
  if (!hasApprovalAuthority(input.approvalAuthority)) {
    return null;
  }
  if (!hasEvaluatedAt(input.approvalEvaluatedAt)) {
    return "missing_approval_evaluated_at";
  }
  return null;
}
