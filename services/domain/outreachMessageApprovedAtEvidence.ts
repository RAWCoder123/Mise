/**
 * Structural audit evidence for outreach message approval-time attribution on
 * terminal send claims.
 *
 * `public.outreach_messages.approved_at` is nullable because draft / failed /
 * send_unknown / cancelled rows legitimately leave it null until a later
 * approval UPDATE stamps the timestamp. Soft table constraints only require
 * `approved_at` when `status = 'approved'`. Tip #1328 / ready #1663 closes
 * null `sent_at` on sent/delivered INSERT only; approval-time inserts for
 * those terminal send statuses remain unconstrained on current main.
 *
 * Hosted draft writers INSERT `status = 'draft'` or `'approved'` (stamping
 * `approved_at` only for the approved path). Send transitions UPDATE from
 * approved → sending → sent and preserve the prior approval timestamp.
 * Authenticated client DML is already revoked; service_role retains INSERT
 * and can still mint `sent` / `delivered` rows with `sent_at` set and
 * `approved_at` null — a terminal send claim that audit analysis cannot place
 * back onto an approved draft.
 *
 * This tip fails closed on INSERT when status claims `sent` or `delivered`
 * without a non-null `approved_at`. It does not restore a table-level NOT
 * NULL / status-implies-approval CHECK (that would expand beyond this
 * INSERT-only tip boundary and block legitimate draft / failure rows),
 * rewrite outreach-agent / outreach-webhook writers, or require approval time
 * when status is still draft / approved / sending or already failed /
 * send_unknown. Soft-seq onto tip #1809 (sent_at). Sibling of tip
 * provider_message_id (#1775), tip last_event_at (#1808), and tip failure /
 * suppression last_error stacks (#1806 / #1807). Soft-seq stamps
 * provider_message_id / sent_at / last_event_at on fail+success fixtures so
 * those tips do not shadow the exact approved_at error.
 */

export type OutreachMessageApprovedAtStatus =
  | "draft"
  | "approved"
  | "sending"
  | "sent"
  | "delivered"
  | "failed"
  | "send_unknown"
  | "bounced"
  | "complained"
  | "suppressed"
  | "cancelled";

function hasTimestamp(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

function requiresApprovalTime(status: string | null | undefined): boolean {
  return status === "sent" || status === "delivered";
}

/**
 * Domain rejection reason for missing approval-time attribution on an outreach
 * message insert. Returns null when status is not sent/delivered, or when a
 * non-empty approved_at value is present for those statuses.
 */
export function validateOutreachMessageApprovedAtEvidence(input: {
  status?: OutreachMessageApprovedAtStatus | string | null;
  approvedAt?: string | null;
}): string | null {
  if (!requiresApprovalTime(input.status)) {
    return null;
  }
  if (!hasTimestamp(input.approvedAt)) {
    return "missing_approved_at";
  }
  return null;
}
