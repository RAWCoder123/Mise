/**
 * Structural audit evidence for outreach lead approval-time attribution on
 * post-funnel statuses.
 *
 * `public.outreach_leads.approved_at` is nullable because new / bounced /
 * unsubscribed / invalid rows legitimately leave it null until an explicit
 * approval UPDATE stamps the timestamp. Soft table constraints only require
 * `approved_at` (with `verified_at`) when `status = 'approved'`. They do not
 * require approval time when status already claims `contacted`, `replied`,
 * `interested`, or `not_interested`.
 *
 * Hosted lead creation INSERTs `status = 'new'` with `approved_at` null.
 * Approval UPDATEs stamp `approved_at` and `verified_at` while status becomes
 * `approved`. Later send and reply paths UPDATE into `contacted` / `replied` /
 * `interested` / `not_interested` and preserve the prior approval timestamp.
 * Claim / send selection already requires `lead.approved_at is not null`.
 * Authenticated client DML is already revoked; service_role retains INSERT and
 * can still mint post-funnel statuses with `approved_at` null — a contacted or
 * reply-outcome lead that audit analysis cannot place back onto an approved
 * contact.
 *
 * This tip fails closed on INSERT when status claims `contacted`, `replied`,
 * `interested`, or `not_interested` without a non-null `approved_at`. It does
 * not restore a table-level NOT NULL / status-implies-approval CHECK (that
 * would expand beyond this INSERT-only tip boundary and block legitimate new /
 * bounce / unsubscribe rows), rewrite outreach-agent / outreach-webhook
 * writers, or require approval time when status is still new / approved
 * (approved already has a soft CHECK) or already bounced / unsubscribed /
 * invalid. Orthogonal to tip stacks through #1675, including outreach
 * enrollment approved_at (#1338/#1668, #1340/#1671, #1358/#1675) and outreach
 * message approved_at (#1337/#1339). Soft contested merge: stamp `verified_at`
 * on null-reject fixtures so sibling tip #1348 (post-funnel verified_at) does
 * not shadow this tip's exact error. Leave new / approved / bounced /
 * unsubscribed / invalid inserts without approved_at alone. Leave verified_at
 * enforcement to sibling tip #1348.
 */

export type OutreachLeadApprovedAtStatus =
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

function requiresApprovalTime(status: string | null | undefined): boolean {
  return (
    status === "contacted" ||
    status === "replied" ||
    status === "interested" ||
    status === "not_interested"
  );
}

/**
 * Domain rejection reason for missing approval-time attribution on an outreach
 * lead insert. Returns null when status is not a post-funnel claim, or when a
 * non-empty approved_at value is present for those statuses.
 */
export function validateOutreachLeadApprovedAtEvidence(input: {
  status?: OutreachLeadApprovedAtStatus | string | null;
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
