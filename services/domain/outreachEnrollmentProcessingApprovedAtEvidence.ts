/**
 * Structural audit evidence for outreach enrollment approval-time attribution
 * on in-flight processing claims.
 *
 * `public.outreach_enrollments.approved_at` is nullable because queued /
 * awaiting_review / replied / suppressed / attention_required rows
 * legitimately leave it null until a later lead-approval UPDATE stamps the
 * timestamp (and webhook reply paths may leave it null forever). Soft table
 * constraints do not require `approved_at` when `status` claims `processing`.
 * Tip #1786 / alone-OK #1668 close null `approved_at` on ready / contacted /
 * completed INSERT only; tips #1672 / #1673 (drafts #1335 / #1336) close null
 * `claimed_at` / `claimed_from_status` on processing INSERT only. Processing
 * approval-time inserts remain unconstrained on tip #1788 until this tip
 * lands.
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
 * contacted / completed approval-time inserts stay with tip #1786 / alone-OK
 * #1668. Soft-seq onto tip #1788 (outreach enrollment completed last_sent_at).
 * Soft contested merge: stamp claimed_at / claimed_from_status on processing
 * fixtures so this tip coexists with #1672 / #1673; stamp approved_at on the
 * sibling ready fixture so this tip coexists with tip #1786 / alone-OK #1668;
 * leave awaiting_review alone — that status precedes lead approval. Leave
 * replied / interested / not_interested alone — webhook can reply from queued
 * without a prior approval stamp. Tip stacks through #1788 already include
 * enrollment approved_at and contacted/completed last_sent_at.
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
