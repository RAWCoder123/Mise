/**
 * Structural audit evidence for outreach message cancellation attribution.
 *
 * `public.outreach_messages.last_error` is nullable because draft / approved /
 * sending / sent / delivered rows legitimately leave it null. Hosted cancel
 * transitions already stamp a bounded reason into `last_error` when UPDATEing
 * draft / approved messages to `cancelled` (unsubscribe, reply recorded,
 * hard-bounce suppression, and related stop paths).
 *
 * Tip #1326 / ready #1661 closes null / blank `last_error` on failed /
 * send_unknown INSERT only. Tip #1342 closes null / blank `last_error` on
 * bounced / complained / suppressed INSERT only. On current main, any INSERT
 * that reaches the table can still mint a `cancelled` message with
 * `last_error` null or blank — a terminal stop claim that audit analysis
 * cannot explain. Authenticated client DML is already revoked; service_role
 * retains INSERT and can still mint unexplained cancellations directly.
 *
 * This tip fails closed on INSERT when status claims `cancelled` without a
 * non-empty `last_error`. It does not restore a table-level NOT NULL /
 * status-implies-error CHECK (that would block legitimate draft / sent rows),
 * rewrite outreach-agent / outreach-webhook writers, or require cancellation
 * evidence when status is still draft / approved / sending / sent / delivered
 * / failed / send_unknown or already bounced / complained / suppressed.
 * Alone-OK vs tip stacks through #1677. Soft contested merge: stamp
 * `provider_message_id`, `sent_at`, and `approved_at` on sent leave-alone for
 * #1352/#1328/#1663/#1337/#1665; stamp `last_error` and `last_event_at` on
 * failed leave-alone for #1326/#1661/#1341/#1666. Leave failed / send_unknown
 * under #1326/#1661; leave bounced / complained / suppressed under #1342.
 * Ready re-cut of draft #1357.
 */

export type OutreachMessageCancelledErrorStatus =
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

function hasText(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

/**
 * Domain rejection reason for missing cancellation evidence on an outreach
 * message insert. Returns null when status is not cancelled, or when a
 * non-empty last_error is present for that status.
 */
export function validateOutreachMessageCancelledErrorEvidence(input: {
  status?: OutreachMessageCancelledErrorStatus | string | null;
  lastError?: string | null;
}): string | null {
  if (input.status !== "cancelled") {
    return null;
  }
  if (!hasText(input.lastError)) {
    return "missing_last_error";
  }
  return null;
}
