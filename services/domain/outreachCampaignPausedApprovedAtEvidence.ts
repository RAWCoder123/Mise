/**
 * Structural audit evidence for outreach campaign approval-time attribution on
 * paused statuses.
 *
 * `public.outreach_campaigns.approved_at` is nullable because draft / completed
 * rows legitimately leave it null until a later activate UPDATE stamps the
 * timestamp. Soft table constraints only require `approved_at` when
 * `status = 'active'` (`outreach_campaign_activation_approved`). They do not
 * require approval time when status claims paused. Tip #1343 closes null
 * `activated_at` on paused INSERT only; tip #1332 closes null `activated_at`
 * on active INSERT only.
 *
 * Hosted `pauseCampaign` UPDATEs `status` from `active` to `paused` and does
 * not clear `approved_at`; the row already carries approval time from the
 * earlier activate UPDATE. Hosted `activateCampaign` stamps both
 * `approved_at` and `activated_at` when moving draft / paused into active.
 * On current main, any INSERT that reaches the table can still mint
 * `status = 'paused'` with `approved_at` null — a "paused" campaign that was
 * never approved. Authenticated client DML is already revoked; service_role
 * retains INSERT and can still mint unapproved paused claims directly. Create
 * writers INSERT `status = 'draft'` with `approved_at` null, then stamp
 * evidence on the activate UPDATE before any pause.
 *
 * This tip fails closed on INSERT when status claims `paused` without a
 * non-null `approved_at`. It does not restore a table-level NOT NULL /
 * status-implies-approval CHECK (that would also force approval time on
 * UPDATE paths outside this tip's INSERT boundary and block legitimate draft /
 * completed rows), rewrite outreach-agent writers, or require approval time
 * when status is still draft / active / completed. Orthogonal to tip stacks
 * #1263–#1348, including outreach campaign activated_at on paused (#1343) and
 * active (#1332). Soft contested merge: fail fixtures stamp `activated_at` so
 * #1343 does not shadow this tip's exact error; #1343 paused success fixtures
 * already stamp `approved_at`. Leave draft / active / completed alone.
 */

export type OutreachCampaignPausedApprovedAtStatus =
  | "draft"
  | "active"
  | "paused"
  | "completed";

function hasTimestamp(value: string | Date | null | undefined): boolean {
  if (value instanceof Date) {
    return !Number.isNaN(value.getTime());
  }
  return typeof value === "string" && Boolean(value.trim());
}

function requiresApprovalTime(status: string | null | undefined): boolean {
  return status === "paused";
}

/**
 * Domain rejection reason for missing approval-time attribution on a paused
 * outreach campaign insert. Returns null when status is not paused, or when a
 * non-empty approved_at value is present for paused status.
 */
export function validateOutreachCampaignPausedApprovedAtEvidence(input: {
  status?: OutreachCampaignPausedApprovedAtStatus | string | null;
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
