/**
 * Structural audit evidence for outreach enrollment claim-time attribution
 * when a claim source status is already present.
 *
 * `public.outreach_enrollments.claimed_at` is nullable because queued /
 * awaiting_review / ready / contacted / replied / completed / suppressed /
 * attention_required rows legitimately leave it null until a later claim
 * UPDATE stamps the claim time (and claim-release / timeout paths clear both
 * claimed_at and claimed_from_status together). Soft table constraints only
 * validate the claimed_from_status enum when the column is set; they do not
 * require `claimed_at` whenever `claimed_from_status` is already stamped.
 *
 * Tip #1335 / ready #1672 closes null `claimed_at` on processing INSERT only.
 * Tip #1336 / ready #1673 closes null `claimed_from_status` on processing
 * INSERT only. Tip #1360 closes null `claimed_from_status` whenever
 * `claimed_at` is already set on any INSERT. Tip #1340 / ready #1671 closes
 * null `approved_at` on processing INSERT only; tip #1338 / ready #1668 closes
 * null `approved_at` on ready/contacted/completed INSERT only. Hosted claim
 * transitions already stamp both claim fields together on UPDATE into
 * `status = 'processing'`. On current main, any INSERT that reaches the table
 * can still mint a non-null `claimed_from_status` with `claimed_at` null on
 * queued / ready / contacted / processing / or any other status — a
 * claim-source label that audit analysis cannot place onto a claim time.
 *
 * Authenticated client DML is already revoked; service_role retains INSERT and
 * can still mint timeless claim sources directly. Enrollment writers INSERT
 * status = 'queued' (or ready / awaiting_review) with both claim fields null,
 * then stamp evidence on the claim UPDATE.
 *
 * This tip fails closed on INSERT when `claimed_from_status` is non-null and
 * `claimed_at` is null. It does not restore a table-level NOT NULL /
 * claimed_from_status-implies-time CHECK (that would expand beyond this
 * INSERT-only tip boundary), rewrite outreach-agent writers, or require claim
 * time when claimed_from_status is still null. Orthogonal to tip stacks
 * through #1673, including processing claimed_at (#1335 / #1672), processing
 * claimed_from_status (#1336 / #1673), processing approved_at (#1340 / #1671),
 * ready/contacted/completed approved_at (#1338 / #1668), contacted/completed
 * last_sent_at (#1333/#1334 / #1669/#1670), and claimed_at⇒source (#1360). Soft
 * contested merge: companion claimed_at⇒source tip #1360 — overlapping success
 * fixtures already stamp both fields together, and the overlapping
 * processing+claimed_from_status+null-claimed_at reject path raises the same
 * exception message as #1335/#1672; soft-seq stamp approved_at on processing
 * and ready reject/success fixtures for #1671/#1668 coexistence; leave the
 * processing-without-claimed_from_status escape Alone-OK (soft contested with
 * #1671/#1672/#1673). Leave queued inserts without claimed_from_status alone.
 */

export type OutreachEnrollmentClaimedFromStatusTimeStatus =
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
 * Domain rejection reason for missing claim-time attribution when a claim
 * source status is already present on an outreach enrollment insert. Returns
 * null when claimed_from_status is absent, or when a non-empty claimed_at
 * value is present. Enum membership remains the table CHECK's job.
 */
export function validateOutreachEnrollmentClaimedFromStatusTimeEvidence(input: {
  status?: OutreachEnrollmentClaimedFromStatusTimeStatus | string | null;
  claimedAt?: string | Date | null;
  claimedFromStatus?: OutreachEnrollmentClaimedFromStatus | string | null;
}): string | null {
  if (!hasClaimedFromStatus(input.claimedFromStatus)) {
    return null;
  }
  if (!hasClaimedAt(input.claimedAt)) {
    return "missing_claimed_at";
  }
  return null;
}
