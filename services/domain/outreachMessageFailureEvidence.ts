/**
 * Structural audit evidence for outreach message failure attribution.
 *
 * `public.outreach_messages.last_error` is nullable because draft / approved /
 * sending / sent / delivered rows legitimately leave it null. Hosted fail and
 * send_unknown transitions already stamp a bounded reason into `last_error`
 * when UPDATEing out of an in-flight send.
 *
 * On current main, any INSERT that reaches the table can still mint a
 * `failed` or `send_unknown` message with `last_error` null or blank — a
 * terminal non-success send that audit analysis cannot explain. Authenticated
 * client DML is already revoked; service_role retains INSERT and can still
 * mint unexplained failures directly.
 *
 * This tip fails closed on INSERT when status claims `failed` or
 * `send_unknown` without a non-empty `last_error`. It does not restore a
 * table-level NOT NULL / status-implies-error CHECK (that would block
 * legitimate draft / sent rows), rewrite outreach writers, or require failure
 * evidence when status is still draft / approved / sending or already sent /
 * delivered. Soft-seq of alone-OK #1661 / draft #1326 onto tip #1805.
 * Orthogonal to tip stacks through #1805 (including cancelled last_error
 * #1783 and sent/delivered provider_message_id #1775) and mise_actions
 * failure evidence. Sibling of supplier-email delivery failure evidence
 * (#1652 / draft #1323) and outreach suppression-error tip (#1342). Soft
 * contested: stamp `last_event_at` on failed success fixtures for
 * coexistence with #1341/#1666, and `provider_message_id` / `sent_at` /
 * `approved_at` on sent success fixtures for tip #1775 and coexistence with
 * #1328/#1663/#1337/#1665. Leave bounced / complained / suppressed /
 * cancelled alone (#1342 / #1357 / tip #1783).
 */

export type OutreachMessageFailureStatus =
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
 * Domain rejection reason for missing failure evidence on an outreach
 * message insert. Returns null when status is not failed/send_unknown, or
 * when a non-empty last_error is present for those statuses.
 */
export function validateOutreachMessageFailureEvidence(input: {
  status?: OutreachMessageFailureStatus | string | null;
  lastError?: string | null;
}): string | null {
  if (input.status !== "failed" && input.status !== "send_unknown") {
    return null;
  }
  if (!hasText(input.lastError)) {
    return "missing_last_error";
  }
  return null;
}
