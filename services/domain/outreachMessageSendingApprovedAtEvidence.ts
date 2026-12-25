/**
 * Structural audit evidence for outreach message approval-time attribution on
 * in-flight sending claims.
 *
 * Soft-seq onto tip #1810. `public.outreach_messages.approved_at` is nullable
 * because draft / failed / send_unknown / cancelled rows legitimately leave
 * it null until a later approval UPDATE stamps the timestamp. Soft table
 * constraints only require `approved_at` when `status = 'approved'`. Tip
 * #1810 closes null `approved_at` on sent/delivered INSERT only; tip #1809
 * closes null `sent_at` on those terminal statuses. In-flight `sending`
 * inserts remain unconstrained on those tips until this tip lands.
 *
 * Hosted draft writers INSERT `status = 'draft'` or `'approved'` (stamping
 * `approved_at` only for the approved path). Send transitions UPDATE from
 * approved → sending → sent and preserve the prior approval timestamp.
 * Authenticated client DML is already revoked; service_role retains INSERT
 * and can still mint `sending` rows with `approved_at` null — an in-flight
 * send claim that audit analysis cannot place back onto an approved draft.
 *
 * This tip fails closed on INSERT when status claims `sending` without a
 * non-null `approved_at`. It does not restore a table-level NOT NULL /
 * status-implies-approval CHECK (that would expand beyond this INSERT-only
 * tip boundary and block legitimate draft / failure rows), rewrite
 * outreach-agent / outreach-webhook writers, or require approval time when
 * status is still draft / approved or already failed / send_unknown /
 * cancelled. Terminal sent/delivered approval-time inserts stay with tip
 * #1810. Soft contested merge onto tip #1810: stamp last_error (#1806) and
 * last_event_at (#1808) on the failed leave-alone fixture; tip sibling
 * leave-alones do not INSERT `sending` without `approved_at` — no dual
 * leave-alone fixture flip.
 */

export type OutreachMessageSendingApprovedAtStatus =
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

function hasTimestamp(value: string | Date | null | undefined): boolean {
  if (value instanceof Date) {
    return !Number.isNaN(value.getTime());
  }
  return typeof value === "string" && Boolean(value.trim());
}

function requiresApprovalTime(status: string | null | undefined): boolean {
  return status === "sending";
}

/**
 * Domain rejection reason for missing approval-time attribution on a sending
 * outreach message insert. Returns null when status is not sending, or when a
 * non-empty approved_at value is present for sending status.
 */
export function validateOutreachMessageSendingApprovedAtEvidence(input: {
  status?: OutreachMessageSendingApprovedAtStatus | string | null;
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
