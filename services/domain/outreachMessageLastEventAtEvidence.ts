/**
 * Structural audit evidence for outreach message provider-event time
 * attribution on terminal webhook statuses.
 *
 * `public.outreach_messages.last_event_at` is nullable because draft /
 * approved / sending / sent / send_unknown / cancelled rows legitimately
 * leave it null until a later provider webhook UPDATE stamps the timestamp.
 * Soft table constraints only require `approved_at` when status = 'approved'.
 * Soft-seq of alone-OK #1666 / draft #1341 onto tip #1807. Tip #1806 / #1661
 * closes null `last_error` on failed/send_unknown INSERT; tip #1807 / #1342
 * closes null `last_error` on bounce/complaint/suppression INSERT; tip
 * stacks through #1773–#1777 close bounce/complaint/suppressed/sent/
 * delivered `sent_at` / `provider_message_id` / `approved_at` on their
 * statuses. Alone-OK #1663 / #1665 close null `sent_at` / `approved_at` on
 * sent/delivered INSERT (not yet on tip). Provider-event time inserts remain
 * unconstrained on tip #1807 without this tip.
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
 * cancelled. Soft contested: stamp provider_message_id / sent_at /
 * approved_at / last_error on fixtures so tip siblings do not shadow the
 * exact last_event_at error. Tip sibling leave-alone fixtures already stamp
 * last_event_at for #1666 coexistence — no dual leave-alone fixture flip.
 * Leave sent / send_unknown / cancelled alone.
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
