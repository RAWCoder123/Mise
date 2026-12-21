/**
 * Structural audit evidence for processing outreach enrollment claim-source
 * attribution.
 *
 * `public.outreach_enrollments.claimed_from_status` is nullable because queued /
 * awaiting_review / ready / contacted / replied / completed / suppressed /
 * attention_required rows legitimately leave it null until a later claim
 * UPDATE stamps the prior status (and claim-release / timeout paths clear it
 * again). Soft table constraints only validate the enum when the column is
 * set; they do not require `claimed_from_status` when `status` claims
 * `processing`. Tip #1790 / alone-OK #1672 closes null `claimed_at` on
 * processing INSERT only; tip #1789 / alone-OK #1671 closes null
 * `approved_at` on processing INSERT only; tip #1787 / alone-OK #1669 and tip
 * #1788 / alone-OK #1670 close contacted/completed `last_sent_at` INSERT
 * only; tip #1786 / alone-OK #1668 close null `approved_at` on ready /
 * contacted / completed INSERT only. Claim-source inserts remain
 * unconstrained on tip #1790 until this tip lands.
 *
 * Hosted claim transitions already stamp `claimed_from_status` when UPDATEing
 * into `processing`. On tip #1790, any INSERT that reaches the table can still
 * mint `status = 'processing'` with `claimed_from_status` null — a
 * "processing" enrollment that audit analysis cannot place back onto its prior
 * queue state. Authenticated client DML is already revoked; service_role
 * retains INSERT and can still mint sourceless processing claims directly.
 * Enrollment writers INSERT `status = 'queued'` (or ready / awaiting_review)
 * with `claimed_from_status` null, then stamp evidence on the claim UPDATE.
 *
 * This tip fails closed on INSERT when status claims `processing` without a
 * non-null `claimed_from_status`. It does not restore a table-level NOT NULL /
 * status-implies-source CHECK (that would expand beyond this INSERT-only tip
 * boundary), rewrite outreach-agent writers, or require claim source when
 * status is still queued / ready / contacted / completed / replied /
 * suppressed. Soft-seq onto tip #1790 (outreach enrollment processing
 * claimed_at). Soft contested merge: stamp claimed_at and approved_at on
 * processing null-reject / success / explicit-null fixtures so this tip
 * coexists with tip #1790 / alone-OK #1672 and tip #1789 / alone-OK #1671;
 * stamp approved_at and last_sent_at on the sibling contacted fixture so this
 * tip coexists with tip #1786 / #1787 / alone-OK #1668/#1669; stamp
 * approved_at on the sibling ready fixture so this tip coexists with tip
 * #1786 / alone-OK #1668; leave queued alone. Tip stacks through #1790
 * already include enrollment approved_at, contacted/completed last_sent_at,
 * processing approved_at, and processing claimed_at. Create writers stay
 * queued/ready/awaiting_review-only.
 */

export type OutreachEnrollmentProcessingClaimedFromStatusStatus =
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

export type OutreachEnrollmentClaimedFromStatus =
  | "queued"
  | "ready"
  | "contacted";

function hasClaimedFromStatus(
  value: OutreachEnrollmentClaimedFromStatus | string | null | undefined
): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

function requiresClaimedFromStatus(status: string | null | undefined): boolean {
  return status === "processing";
}

/**
 * Domain rejection reason for missing claim-source attribution on a processing
 * outreach enrollment insert. Returns null when status is not processing, or
 * when a non-empty claimed_from_status value is present for processing status.
 * Enum membership remains the table CHECK's job.
 */
export function validateOutreachEnrollmentProcessingClaimedFromStatusEvidence(input: {
  status?: OutreachEnrollmentProcessingClaimedFromStatusStatus | string | null;
  claimedFromStatus?: OutreachEnrollmentClaimedFromStatus | string | null;
}): string | null {
  if (!requiresClaimedFromStatus(input.status)) {
    return null;
  }
  if (!hasClaimedFromStatus(input.claimedFromStatus)) {
    return "missing_claimed_from_status";
  }
  return null;
}
