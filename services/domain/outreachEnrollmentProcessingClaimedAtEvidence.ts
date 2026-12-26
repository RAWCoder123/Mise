/**
 * Structural audit evidence for processing outreach enrollment claim-time
 * attribution.
 *
 * `public.outreach_enrollments.claimed_at` is nullable because queued /
 * awaiting_review / ready / contacted / replied / completed / suppressed /
 * attention_required rows legitimately leave it null until a later claim
 * UPDATE stamps the timestamp (and claim-release / timeout paths clear it
 * again). Soft table constraints do not require `claimed_at` when `status`
 * claims `processing`. Tip #1787 / alone-OK #1669 and tip #1788 / alone-OK
 * #1670 close contacted/completed `last_sent_at` INSERT gaps only; tip
 * #1786 / alone-OK #1668 close null `approved_at` on ready / contacted /
 * completed INSERT only; tip #1789 / alone-OK #1671 close null
 * `approved_at` on processing INSERT only; tip #1673 (draft #1336) closes
 * null `claimed_from_status` on processing INSERT only. Processing
 * claim-time inserts remain unconstrained on tip #1789 until this tip lands.
 *
 * Hosted claim transitions already stamp `claimed_at` when UPDATEing into
 * `processing`. On tip #1789, any INSERT that reaches the table can still
 * mint `status = 'processing'` with `claimed_at` null — a "processing"
 * enrollment that audit analysis cannot place in claim time. Authenticated
 * client DML is already revoked; service_role retains INSERT and can still
 * mint untimed processing claims directly. Enrollment writers INSERT
 * `status = 'queued'` (or ready / awaiting_review) with `claimed_at` null,
 * then stamp evidence on the claim UPDATE.
 *
 * This tip fails closed on INSERT when status claims `processing` without a
 * non-null `claimed_at`. It does not restore a table-level NOT NULL /
 * status-implies-timestamp CHECK (that would expand beyond this INSERT-only
 * tip boundary), rewrite outreach-agent writers, or require claim time when
 * status is still queued / ready / contacted / completed / replied /
 * suppressed. Soft-seq onto tip #1789 (outreach enrollment processing
 * approved_at). Soft contested merge: stamp approved_at on processing
 * null-reject / success / explicit-null fixtures so this tip coexists with
 * tip #1789 / alone-OK #1671; stamp claimed_from_status on those same
 * fixtures so this tip coexists with #1673; stamp approved_at and
 * last_sent_at on the sibling contacted fixture so this tip coexists with
 * tip #1786 / #1787 / alone-OK #1668/#1669; stamp approved_at on the sibling
 * ready fixture so this tip coexists with tip #1786 / alone-OK #1668; leave
 * queued alone. Tip stacks through #1789 already include enrollment
 * approved_at, contacted/completed last_sent_at, and processing approved_at.
 */

export type OutreachEnrollmentProcessingClaimedAtStatus =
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

function requiresClaimedAt(status: string | null | undefined): boolean {
  return status === "processing";
}

/**
 * Domain rejection reason for missing claim-time attribution on a processing
 * outreach enrollment insert. Returns null when status is not processing, or
 * when a non-empty claimed_at value is present for processing status.
 */
export function validateOutreachEnrollmentProcessingClaimedAtEvidence(input: {
  status?: OutreachEnrollmentProcessingClaimedAtStatus | string | null;
  claimedAt?: string | Date | null;
}): string | null {
  if (!requiresClaimedAt(input.status)) {
    return null;
  }
  if (!hasTimestamp(input.claimedAt)) {
    return "missing_claimed_at";
  }
  return null;
}
