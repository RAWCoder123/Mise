/**
 * Structural audit evidence for outreach enrollment approval-time attribution
 * on attention_required terminal claims.
 *
 * `public.outreach_enrollments.approved_at` is nullable because queued /
 * awaiting_review / replied / suppressed rows legitimately leave it null until
 * a later lead-approval UPDATE stamps the timestamp (and webhook reply paths
 * may leave it null forever). Soft table constraints do not require
 * `approved_at` when `status` claims `attention_required`. Tip #1338 / #1668
 * close null `approved_at` on ready / contacted / completed INSERT only; tip
 * #1340 / #1671 close null `approved_at` on processing INSERT only.
 *
 * Hosted attention transitions are UPDATE-only: the agent marks
 * `attention_required` from an in-flight `processing` claim that already
 * required `approved_at`, and the webhook marks `attention_required` from
 * `contacted` / `completed` after a successful send that likewise required
 * approval. Authenticated client DML is already revoked; service_role retains
 * INSERT and can still mint `attention_required` rows with `approved_at`
 * null — a terminal attention claim that audit analysis cannot place back
 * onto an approved lead. Enrollment writers INSERT `status = 'queued'` with
 * `approved_at` null, then stamp evidence on the approval UPDATE.
 *
 * This tip fails closed on INSERT when status claims `attention_required`
 * without a non-null `approved_at`. It does not restore a table-level NOT NULL
 * / status-implies-approval CHECK (that would expand beyond this INSERT-only
 * tip boundary and block legitimate queued / reply / suppression rows),
 * rewrite outreach-agent / outreach-webhook writers, or require approval time
 * when status is still queued / awaiting_review or already ready / processing /
 * contacted / completed / replied / interested / not_interested / suppressed.
 * Ready / contacted / completed approval-time inserts stay with tip #1338 /
 * #1668. Processing approval-time inserts stay with tip #1340 / #1671.
 * Orthogonal to tip stacks through #1792. Soft contested merge: stamp
 * `approved_at` on sibling ready / processing fixtures for #1668 / #1671 /
 * #1786 / #1789, and stamp claim fields on processing seeds for #1672 / #1673 /
 * #1674 / #1790 / #1791 / #1792. Leave awaiting_review alone — that status
 * precedes lead approval. Leave replied / interested / not_interested alone —
 * webhook can reply from queued without a prior approval stamp. Leave
 * suppressed alone — bounce suppression can UPDATE queued enrollments that
 * never carried `approved_at`. Leave queued alone.
 */

export type OutreachEnrollmentAttentionApprovedAtStatus =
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
  return status === "attention_required";
}

/**
 * Domain rejection reason for missing approval-time attribution on an
 * attention_required outreach enrollment insert. Returns null when status is
 * not attention_required, or when a non-empty approved_at value is present for
 * attention_required status.
 */
export function validateOutreachEnrollmentAttentionApprovedAtEvidence(input: {
  status?: OutreachEnrollmentAttentionApprovedAtStatus | string | null;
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
