/**
 * Structural audit evidence for outreach enrollment approval-time attribution
 * on ready / contacted / completed claims.
 *
 * `public.outreach_enrollments.approved_at` is nullable because queued /
 * awaiting_review / processing / replied / suppressed / attention_required
 * rows legitimately leave it null until a later lead-approval UPDATE stamps
 * the timestamp (and webhook reply paths may leave it null forever). Soft
 * table constraints do not require `approved_at` when `status` claims
 * `ready`, `contacted`, or `completed`. Tips #1333 / #1334 close null
 * `last_sent_at` on contacted / completed INSERT only; approval-time inserts
 * for those send-pipeline statuses remain unconstrained on current main and
 * on those tips (and on ready message tips through #1667).
 *
 * Hosted lead approval stamps `approved_at` on UPDATE while status is still
 * `queued`. Later send-pipeline transitions UPDATE into `ready` / `contacted`
 * / `completed` and preserve the prior approval timestamp. Claim selection
 * already requires `enrollment.approved_at is not null`. Authenticated client
 * DML is already revoked; service_role retains INSERT and can still mint
 * `ready` / `contacted` / `completed` rows with `approved_at` null — a
 * send-pipeline enrollment that audit analysis cannot place back onto an
 * approved lead. Enrollment writers INSERT `status = 'queued'` with
 * `approved_at` null, then stamp evidence on the approval UPDATE.
 *
 * This tip fails closed on INSERT when status claims `ready`, `contacted`, or
 * `completed` without a non-null `approved_at`. It does not restore a
 * table-level NOT NULL / status-implies-approval CHECK (that would expand
 * beyond this INSERT-only tip boundary and block legitimate queued / reply /
 * suppression rows), rewrite outreach-agent / outreach-webhook writers, or
 * require approval time when status is still queued / processing /
 * awaiting_review or already replied / interested / not_interested /
 * suppressed. Orthogonal to tip stacks through #1667, including outreach
 * enrollment contacted/completed last_sent_at (#1333/#1334), processing
 * claimed_at / claimed_from_status (#1335/#1336), and outreach message
 * approved_at (#1337 / ready #1665). Soft contested merge: stamp
 * `last_sent_at` on contacted / completed null-reject fixtures so this tip
 * coexists with #1333 / #1334; those tips' contacted / completed success
 * fixtures and sibling ready fixtures that omit `approved_at` need the
 * approval timestamp once this lands. Leave replied / interested /
 * not_interested alone — webhook can reply from queued without a prior
 * approval stamp.
 */

export type OutreachEnrollmentApprovedAtStatus =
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
  return status === "ready" || status === "contacted" || status === "completed";
}

/**
 * Domain rejection reason for missing approval-time attribution on an outreach
 * enrollment insert. Returns null when status is not ready/contacted/completed,
 * or when a non-empty approved_at value is present for those statuses.
 */
export function validateOutreachEnrollmentApprovedAtEvidence(input: {
  status?: OutreachEnrollmentApprovedAtStatus | string | null;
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
