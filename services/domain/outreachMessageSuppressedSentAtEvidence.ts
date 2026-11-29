/**
 * Structural audit evidence for outreach message send-time attribution on
 * suppressed terminal status.
 *
 * `public.outreach_messages.sent_at` is nullable because draft / approved /
 * sending / failed / send_unknown / cancelled / bounced / complained rows
 * legitimately leave it null until a later send UPDATE stamps the timestamp
 * (and some of those statuses never receive a send stamp, or are owned by
 * sibling tips). Soft table constraints only require `approved_at` when
 * `status = 'approved'`. Tip #1328 closes null `sent_at` on sent / delivered
 * INSERT only. Tip #1350 closes null `sent_at` on bounced / complained INSERT
 * only. Tips #1341 / #1342 / #1354 close last_event_at / last_error /
 * provider_message_id on suppressed INSERT paths; send-time inserts for
 * suppressed remain unconstrained on current main and on those tips.
 *
 * A provider suppression event implies the message was previously accepted
 * for delivery. Hosted send UPDATEs stamp `sent_at` together with
 * `status = 'sent'` and `provider_message_id`. The outreach webhook finds the
 * row by `provider_message_id` before UPDATEing into `suppressed` for
 * `email.suppressed` → `provider_suppression`, preserving the prior send
 * timestamp. Pre-send unsubscribe / cancel paths set draft / approved
 * messages to `cancelled`, not `suppressed`, so real writers never mint
 * suppressed without a prior send. Authenticated client DML is already
 * revoked; service_role retains INSERT and can still mint `suppressed` rows
 * with `sent_at` null — a terminal provider claim that audit analysis cannot
 * place onto a prior send.
 *
 * This tip fails closed on INSERT when status claims `suppressed` without a
 * non-null `sent_at`. It does not restore a table-level NOT NULL /
 * status-implies-timestamp CHECK (that would expand beyond this INSERT-only
 * tip boundary and block legitimate draft / failure / cancelled rows),
 * rewrite outreach-agent / outreach-webhook writers, or require send time
 * when status is still draft / approved / sending / sent / delivered /
 * failed / send_unknown / bounced / complained / cancelled. Orthogonal to
 * tip stacks #1263–#1354, including outreach message sent_at on
 * sent/delivered (#1328) and bounce/complaint (#1350), and suppressed
 * last_event_at (#1341) / last_error (#1342) / provider_message_id (#1354).
 * Soft contested merge: fail fixtures stamp `last_event_at`, non-blank
 * `last_error`, and non-empty `provider_message_id` so #1341 / #1342 / #1354
 * do not shadow this tip's exact error; #1341 / #1342 / #1350 / #1354
 * suppressed leave-alone or success fixtures that omit `sent_at` need the
 * send timestamp once this lands. Leave bounced / complained without
 * `sent_at` under #1350. Leave cancelled / failed / send_unknown alone.
 */

export type OutreachMessageSuppressedSentAtStatus =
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

function requiresSendTime(status: string | null | undefined): boolean {
  return status === "suppressed";
}

/**
 * Domain rejection reason for missing send-time attribution on a suppressed
 * outreach message insert. Returns null when status is not suppressed, or
 * when a non-empty sent_at value is present for that status.
 */
export function validateOutreachMessageSuppressedSentAtEvidence(input: {
  status?: OutreachMessageSuppressedSentAtStatus | string | null;
  sentAt?: string | Date | null;
}): string | null {
  if (!requiresSendTime(input.status)) {
    return null;
  }
  if (!hasTimestamp(input.sentAt)) {
    return "missing_sent_at";
  }
  return null;
}
