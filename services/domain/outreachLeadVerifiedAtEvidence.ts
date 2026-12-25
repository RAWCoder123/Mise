/**
 * Structural audit evidence for outreach lead verification-time attribution on
 * post-funnel statuses.
 *
 * `public.outreach_leads.verified_at` is nullable because new / bounced /
 * unsubscribed / invalid rows legitimately leave it null until an explicit
 * approval UPDATE stamps the timestamp. Soft table constraints only require
 * `verified_at` (with `approved_at`) when `status = 'approved'`. They do not
 * require verification time when status already claims `contacted`, `replied`,
 * `interested`, or `not_interested`.
 *
 * Hosted lead creation INSERTs `status = 'new'` with `verified_at` null.
 * Approval UPDATEs stamp `verified_at` and `approved_at` while status becomes
 * `approved`. Later send and reply paths UPDATE into `contacted` / `replied` /
 * `interested` / `not_interested` and preserve the prior verification
 * timestamp. Claim / send selection already requires `lead.verified_at is not
 * null`. Authenticated client DML is already revoked; service_role retains
 * INSERT and can still mint post-funnel statuses with `verified_at` null — a
 * contacted or reply-outcome lead that audit analysis cannot place back onto a
 * verified contact.
 *
 * This tip fails closed on INSERT when status claims `contacted`, `replied`,
 * `interested`, or `not_interested` without a non-null `verified_at`. It does
 * not restore a table-level NOT NULL / status-implies-verification CHECK (that
 * would expand beyond this INSERT-only tip boundary and block legitimate new /
 * bounce / unsubscribe rows), rewrite outreach-agent / outreach-webhook
 * writers, or require verification time when status is still new / approved
 * (approved already has a soft CHECK) or already bounced / unsubscribed /
 * invalid. Soft-seq onto tip #1783. Soft contested merge: fail fixtures stamp
 * `approved_at` so sibling tip #1676 / #1347 (post-funnel approved_at) does not
 * shadow this tip's exact error. Leave new / approved / bounced /
 * unsubscribed / invalid inserts without verified_at alone. Leave approved_at
 * enforcement to #1676 / #1347. Ready re-cut of alone-OK #1677 / draft #1348.
 */

export type OutreachLeadVerifiedAtStatus =
  | "new"
  | "approved"
  | "contacted"
  | "replied"
  | "interested"
  | "not_interested"
  | "unsubscribed"
  | "bounced"
  | "invalid";

function hasTimestamp(value: string | Date | null | undefined): boolean {
  if (value instanceof Date) {
    return !Number.isNaN(value.getTime());
  }
  return typeof value === "string" && Boolean(value.trim());
}

function requiresVerificationTime(status: string | null | undefined): boolean {
  return (
    status === "contacted" ||
    status === "replied" ||
    status === "interested" ||
    status === "not_interested"
  );
}

/**
 * Domain rejection reason for missing verification-time attribution on an
 * outreach lead insert. Returns null when status is not a post-funnel claim, or
 * when a non-empty verified_at value is present for those statuses.
 */
export function validateOutreachLeadVerifiedAtEvidence(input: {
  status?: OutreachLeadVerifiedAtStatus | string | null;
  verifiedAt?: string | Date | null;
}): string | null {
  if (!requiresVerificationTime(input.status)) {
    return null;
  }
  if (!hasTimestamp(input.verifiedAt)) {
    return "missing_verified_at";
  }
  return null;
}
