/**
 * Structural audit evidence for outreach message send-time attribution on
 * bounce and complaint terminal statuses.
 *
 * `public.outreach_messages.sent_at` is nullable because draft / approved /
 * sending / failed / send_unknown / cancelled / suppressed rows legitimately
 * leave it null until a later send UPDATE stamps the timestamp (and some of
 * those statuses never receive a send stamp). Soft table constraints only
 * require `approved_at` when `status = 'approved'`. Tip #1328 closes null
 * `sent_at` on sent / delivered INSERT only. Tips #1341 / #1342 close null
 * `last_event_at` / blank `last_error` on bounce / complaint / suppression
 * INSERT paths; send-time inserts for bounce and complaint remain
 * unconstrained on current main and on those tips.
 *
 * A bounce or spam complaint from the provider implies the message was
 * previously accepted for delivery, so hosted send UPDATEs stamp `sent_at`
 * before any later webhook UPDATE into `bounced` / `complained` (which
 * preserves the prior send timestamp). Authenticated client DML is already
 * revoked; service_role retains INSERT and can still mint `bounced` /
 * `complained` rows with `sent_at` null — a terminal provider claim that
 * audit analysis cannot place onto a prior send. Draft writers INSERT
 * `status = 'draft'` / `'approved'` with `sent_at` null, then stamp evidence
 * on the send UPDATE before any bounce / complaint event.
 *
 * This tip fails closed on INSERT when status claims `bounced` or
 * `complained` without a non-null `sent_at`. It does not restore a
 * table-level NOT NULL / status-implies-timestamp CHECK (that would expand
 * beyond this INSERT-only tip boundary and block legitimate draft / failure /
 * cancelled rows), rewrite outreach-agent / outreach-webhook writers, or
 * require send time when status is still draft / approved / sending / sent /
 * delivered / failed / send_unknown / cancelled or already suppressed.
 * Orthogonal to tip stacks #1263–#1349, including outreach message sent_at on
 * sent/delivered (#1328), last_event_at on webhook terminals (#1341), and
 * last_error on bounce/complaint/suppression (#1342). Soft contested merge:
 * fail fixtures stamp `last_event_at` and non-blank `last_error` so #1341 /
 * #1342 do not shadow this tip's exact error; #1341 / #1342 bounce /
 * complaint success fixtures that omit `sent_at` need the send timestamp once
 * this lands. Leave suppressed alone — pre-send suppression / cancel paths
 * remain outside this tip's bounce/complaint boundary.
 */

export type OutreachMessageBounceSentAtStatus =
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
  return status === "bounced" || status === "complained";
}

/**
 * Domain rejection reason for missing send-time attribution on a bounced or
 * complained outreach message insert. Returns null when status is not
 * bounced/complained, or when a non-empty sent_at value is present for those
 * statuses.
 */
export function validateOutreachMessageBounceSentAtEvidence(input: {
  status?: OutreachMessageBounceSentAtStatus | string | null;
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
