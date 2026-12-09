/**
 * Structural audit evidence for outreach message provider-event time
 * attribution on terminal webhook statuses.
 *
 * `public.outreach_messages.last_event_at` is nullable because draft /
 * approved / sending / sent / send_unknown / cancelled rows legitimately
 * leave it null until a later provider webhook UPDATE stamps the timestamp.
 * Soft table constraints only require `approved_at` when status = 'approved'.
 * Tip #1328 / ready #1663 closes null `sent_at` on sent/delivered INSERT;
 * tip #1337 / ready #1665 closes null `approved_at` on sent/delivered INSERT;
 * tip #1326 / ready #1661 closes null `last_error` on failed/send_unknown
 * INSERT. Provider-event time inserts remain unconstrained on current main
 * and on those tips.
 *
 * Hosted outreach-webhook stamps `last_event_at` on UPDATE into delivered /
 * bounced / complained / failed / suppressed. Authenticated client DML is
 * already revoked; service_role retains INSERT and can still mint those
 * statuses with `last_event_at` null — a terminal provider claim that audit
 * analysis cannot place in time. Draft writers INSERT `status = 'draft'` /
 * `'approved'` with `last_event_at` null, then stamp evidence on UPDATE.
 *
 * This tip fails closed on INSERT when status claims delivered / bounced /
 * complained / failed / suppressed without a non-null `last_event_at`. It
 * does not restore a table-level NOT NULL / status-implies-timestamp CHECK
 * (that would also force event time on UPDATE paths outside this tip's
 * INSERT boundary and block legitimate draft / sent / cancelled rows),
 * rewrite outreach-agent / outreach-webhook writers, or require event time
 * when status is still draft / approved / sending / sent / send_unknown /
 * cancelled. Orthogonal to tip stacks through #1665, including outreach
 * message sent_at (#1328 / ready #1663), failure last_error (#1326 / ready
 * #1661), and approved_at on sent/delivered (#1337 / ready #1665). Soft-seq
 * stamps sent_at / approved_at / last_error on fixtures for coexistence with
 * those tips. Leave sent / send_unknown / cancelled alone — those paths do
 * not require a provider delivery event stamp on INSERT.
 */

export type OutreachMessageLastEventAtStatus =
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

function requiresEventTime(status: string | null | undefined): boolean {
  return (
    status === "delivered" ||
    status === "bounced" ||
    status === "complained" ||
    status === "failed" ||
    status === "suppressed"
  );
}

/**
 * Domain rejection reason for missing provider-event time attribution on an
 * outreach message insert. Returns null when status is not a webhook-terminal
 * event status, or when a non-empty last_event_at value is present for those
 * statuses.
 */
export function validateOutreachMessageLastEventAtEvidence(input: {
  status?: OutreachMessageLastEventAtStatus | string | null;
  lastEventAt?: string | Date | null;
}): string | null {
  if (!requiresEventTime(input.status)) {
    return null;
  }
  if (!hasTimestamp(input.lastEventAt)) {
    return "missing_last_event_at";
  }
  return null;
}
