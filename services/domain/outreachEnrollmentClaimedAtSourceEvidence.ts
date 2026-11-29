/**
 * Structural audit evidence for outreach enrollment claim-source attribution
 * when a claim time is already present.
 *
 * `public.outreach_enrollments.claimed_from_status` is nullable because queued /
 * awaiting_review / ready / contacted / replied / completed / suppressed /
 * attention_required rows legitimately leave it null until a later claim
 * UPDATE stamps the prior status (and claim-release / timeout paths clear both
 * claimed_at and claimed_from_status together). Soft table constraints only
 * validate the enum when the column is set; they do not require
 * `claimed_from_status` whenever `claimed_at` is already stamped.
 *
 * Tip #1335 closes null `claimed_at` on processing INSERT only. Tip #1336
 * closes null `claimed_from_status` on processing INSERT only. Hosted claim
 * transitions already stamp both fields together on UPDATE into
 * `status = 'processing'`. On current main, any INSERT that reaches the table
 * can still mint a non-null `claimed_at` with `claimed_from_status` null on
 * queued / ready / contacted / processing / or any other status — a claim
 * timestamp that audit analysis cannot place back onto its prior queue state.
 *
 * Authenticated client DML is already revoked; service_role retains INSERT and
 * can still mint sourceless claim times directly. Enrollment writers INSERT
 * status = 'queued' (or ready / awaiting_review) with both claim fields null,
 * then stamp evidence on the claim UPDATE.
 *
 * This tip fails closed on INSERT when `claimed_at` is non-null and
 * `claimed_from_status` is null. It does not restore a table-level NOT NULL /
 * claimed_at-implies-source CHECK (that would expand beyond this INSERT-only
 * tip boundary), rewrite outreach-agent writers, or require claim source when
 * claimed_at is still null. Orthogonal to tip stacks #1263–#1359, including
 * processing claimed_at (#1335) and processing claimed_from_status (#1336).
 * Soft contested merge: none expected — #1335/#1336 processing success
 * fixtures already stamp claimed_from_status alongside claimed_at, and their
 * overlapping processing+claimed_at+null-source reject path raises the same
 * exception message. Leave queued/ready/contacted inserts without claimed_at
 * alone.
 */

export type OutreachEnrollmentClaimedAtSourceStatus =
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

function hasClaimedAt(value: string | Date | null | undefined): boolean {
  return value instanceof Date || (typeof value === "string" && Boolean(value.trim()));
}

/**
 * Domain rejection reason for missing claim-source attribution when a claim
 * time is already present on an outreach enrollment insert. Returns null when
 * claimed_at is absent, or when a non-empty claimed_from_status value is
 * present. Enum membership remains the table CHECK's job.
 */
export function validateOutreachEnrollmentClaimedAtSourceEvidence(input: {
  status?: OutreachEnrollmentClaimedAtSourceStatus | string | null;
  claimedAt?: string | Date | null;
  claimedFromStatus?: OutreachEnrollmentClaimedFromStatus | string | null;
}): string | null {
  if (!hasClaimedAt(input.claimedAt)) {
    return null;
  }
  if (!hasClaimedFromStatus(input.claimedFromStatus)) {
    return "missing_claimed_from_status";
  }
  return null;
}
