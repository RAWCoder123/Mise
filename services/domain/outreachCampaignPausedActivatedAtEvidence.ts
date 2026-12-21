/**
 * Structural audit evidence for outreach campaign activation-time attribution
 * on paused statuses.
 *
 * `public.outreach_campaigns.activated_at` is nullable because draft /
 * completed rows legitimately leave it null until a later activate UPDATE
 * stamps the timestamp. Soft table constraints only require `approved_at`
 * when `status = 'active'` (`outreach_campaign_activation_approved`). They do
 * not require `activated_at` when status claims paused. Tip #1684 / draft
 * #1332 closes null `activated_at` on active INSERT only.
 *
 * Hosted `pauseCampaign` UPDATEs `status` from `active` to `paused` and does
 * not clear `activated_at`; the row already carries activation time from the
 * earlier activate UPDATE. Hosted `activateCampaign` stamps both
 * `approved_at` and `activated_at` when moving draft / paused into active.
 * On current main, any INSERT that reaches the table can still mint
 * `status = 'paused'` with `activated_at` null — a "paused" campaign that was
 * never activated. Authenticated client DML is already revoked; service_role
 * retains INSERT and can still mint untimed paused claims directly. Create
 * writers INSERT `status = 'draft'` with `activated_at` null, then stamp
 * evidence on the activate UPDATE before any pause.
 *
 * This tip fails closed on INSERT when status claims `paused` without a
 * non-null `activated_at`. It does not restore a table-level NOT NULL /
 * status-implies-timestamp CHECK (that would also force activation time on
 * UPDATE paths outside this tip's INSERT boundary and block legitimate draft /
 * completed rows), rewrite outreach-agent writers, or require activation time
 * when status is still draft / active / completed. Soft-seq onto tip stacks
 * through #1778. Soft contested merge: stamp `activated_at` on active
 * leave-alone for coexistence with tip #1778 / #1684; tip #1778 paused
 * leave-alone also stamps `activated_at` once this tip stacks; paused
 * fixtures already stamp `approved_at` for tip #1349. Leave draft /
 * completed alone. UPDATE escapes remain allowed (INSERT-only).
 */

export type OutreachCampaignPausedActivatedAtStatus =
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

function requiresActivationTime(status: string | null | undefined): boolean {
  return status === "paused";
}

/**
 * Domain rejection reason for missing activation-time attribution on a paused
 * outreach campaign insert. Returns null when status is not paused, or when a
 * non-empty activated_at value is present for paused status.
 */
export function validateOutreachCampaignPausedActivatedAtEvidence(input: {
  status?: OutreachCampaignPausedActivatedAtStatus | string | null;
  activatedAt?: string | Date | null;
}): string | null {
  if (!requiresActivationTime(input.status)) {
    return null;
  }
  if (!hasTimestamp(input.activatedAt)) {
    return "missing_activated_at";
  }
  return null;
}
