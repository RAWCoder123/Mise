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
 * `processing`. Tip #1335 / ready #1672 closes null `claimed_at` on processing
 * INSERT only; tip #1340 / ready #1671 closes null `approved_at` on processing
 * INSERT only; claim-source inserts remain unconstrained on current main.
 *
 * Hosted claim transitions already stamp `claimed_from_status` when UPDATEing
 * into `processing`. On current main, any INSERT that reaches the table can
 * still mint `status = 'processing'` with `claimed_from_status` null — a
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
 * suppressed. Orthogonal to tip stacks through #1672, including processing
 * claimed_at (#1335 / #1672), processing approved_at (#1340 / #1671),
 * ready/contacted/completed approved_at (#1338 / #1668), and
 * contacted/completed last_sent_at (#1333/#1334 / #1669/#1670). Soft contested
 * merge: stamp claimed_at and approved_at on processing fixtures so this tip
 * coexists with #1672/#1671; stamp approved_at/last_sent_at on sibling
 * contacted/ready fixtures for #1668/#1669. Create writers stay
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
