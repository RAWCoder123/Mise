/**
 * Structural audit evidence for outreach enrollment approval-time attribution
 * on in-flight processing claims.
 *
 * `public.outreach_enrollments.approved_at` is nullable because queued /
 * awaiting_review / replied / suppressed / attention_required rows
 * legitimately leave it null until a later lead-approval UPDATE stamps the
 * timestamp (and webhook reply paths may leave it null forever). Soft table
 * constraints do not require `approved_at` when `status` claims `processing`.
 * Tip #1338 closes null `approved_at` on ready / contacted / completed INSERT
 * only; tips #1335 / #1336 close null `claimed_at` / `claimed_from_status` on
 * processing INSERT only. Processing approval-time inserts remain unconstrained
 * on current main and on those tips.
 *
 * Hosted lead approval stamps `approved_at` on UPDATE while status is still
 * `queued`. Claim selection already requires `enrollment.approved_at is not
 * null` before UPDATE into `processing`, and the claim UPDATE preserves the
 * prior approval timestamp. Authenticated client DML is already revoked;
 * service_role retains INSERT and can still mint `processing` rows with
 * `approved_at` null — an in-flight claim that audit analysis cannot place
 * back onto an approved lead. Enrollment writers INSERT `status = 'queued'`
 * with `approved_at` null, then stamp evidence on the approval UPDATE.
 *
 * This tip fails closed on INSERT when status claims `processing` without a
 * non-null `approved_at`. It does not restore a table-level NOT NULL /
 * status-implies-approval CHECK (that would expand beyond this INSERT-only tip
 * boundary and block legitimate queued / reply / suppression rows), rewrite
 * outreach-agent / outreach-webhook writers, or require approval time when
 * status is still queued / awaiting_review or already ready / contacted /
 * completed / replied / interested / not_interested / suppressed. Ready /
 * contacted / completed approval-time inserts stay with tip #1338. Orthogonal
 * to tip stacks #1263–#1339, including outreach enrollment ready/contacted/
 * completed approved_at (#1338), processing claimed_at / claimed_from_status
 * (#1335/#1336), and outreach message sending approved_at (#1339). Soft
 * contested merge: #1335 / #1336 processing success fixtures that omit
 * `approved_at` need the approval timestamp once this lands. Leave
 * awaiting_review alone — that status precedes lead approval. Leave replied /
 * interested / not_interested alone — webhook can reply from queued without a
 * prior approval stamp.
 */

export type OutreachEnrollmentProcessingApprovedAtStatus =
  | "queued"
  | "awaiting_review"
  | "ready"
  | "processing"
  | "contacted"
  | "replied"
  | "interested"
  | "not_interested"
  | "completed"
  | "suppressed"
  | "attention_required";

function hasTimestamp(value: string | Date | null | undefined): boolean {
  if (value instanceof Date) {
    return !Number.isNaN(value.getTime());
  }
  return typeof value === "string" && Boolean(value.trim());
}

function requiresApprovalTime(status: string | null | undefined): boolean {
  return status === "processing";
}

/**
 * Domain rejection reason for missing approval-time attribution on a
 * processing outreach enrollment insert. Returns null when status is not
 * processing, or when a non-empty approved_at value is present for processing
 * status.
 */
export function validateOutreachEnrollmentProcessingApprovedAtEvidence(input: {
  status?: OutreachEnrollmentProcessingApprovedAtStatus | string | null;
  approvedAt?: string | Date | null;
}): string | null {
  if (!requiresApprovalTime(input.status)) {
    return null;
  }
  if (!hasTimestamp(input.approvedAt)) {
    return "missing_approved_at";
  }
  return null;
}
