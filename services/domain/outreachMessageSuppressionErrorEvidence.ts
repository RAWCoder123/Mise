/**
 * Structural audit evidence for outreach message provider-event reason
 * attribution on bounce / complaint / suppression statuses.
 *
 * Soft-seq of alone-OK #1342 onto tip #1806. `public.outreach_messages.last_error`
 * is nullable because draft / approved / sending / sent / delivered /
 * cancelled rows legitimately leave it null. Soft table constraints only
 * require `approved_at` when status = 'approved'. Tip #1806 / #1661 closes
 * null / blank `last_error` on failed / send_unknown INSERT only; tip #1341 /
 * ready #1666 closes null `last_event_at` on delivered / bounced /
 * complained / failed / suppressed INSERT only. Provider-event reason inserts
 * for bounce / complaint / suppression remain unconstrained on current main
 * and on tip #1806 alone.
 *
 * Hosted outreach-webhook stamps `last_error` (and `last_event_at`) on UPDATE
 * into bounced / complained / suppressed. Delivered UPDATE stamps only
 * `last_event_at`. Authenticated client DML is already revoked; service_role
 * retains INSERT and can still mint bounced / complained / suppressed with
 * `last_error` null or blank — a terminal provider claim that audit analysis
 * cannot explain. Draft writers INSERT `status = 'draft'` / `'approved'` with
 * `last_error` null, then stamp evidence on UPDATE.
 *
 * This tip fails closed on INSERT when status claims bounced / complained /
 * suppressed without a non-empty `last_error`. It does not restore a
 * table-level NOT NULL / status-implies-error CHECK (that would also force
 * reason text on UPDATE paths outside this tip's INSERT boundary and block
 * legitimate draft / delivered / cancelled rows), rewrite outreach-agent /
 * outreach-webhook writers, or require reason text when status is still
 * draft / approved / sending / sent / delivered / failed / send_unknown /
 * cancelled. Soft contested: stamp `provider_message_id` / `sent_at` /
 * `approved_at` / `last_event_at` on bounce / complaint / suppression fail
 * and success fixtures so tip #1773 / #1774 / #1776 / #1777 do not shadow the
 * exact suppression last_error error; tip sibling leave-alone fixtures already
 * stamp `last_error`. Leave delivered / failed / send_unknown / cancelled
 * alone (#1806 / tip #1783).
 */

export type OutreachMessageSuppressionErrorStatus =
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

function requiresEventReason(status: string | null | undefined): boolean {
  return (
    status === "bounced" ||
    status === "complained" ||
    status === "suppressed"
  );
}

/**
 * Domain rejection reason for missing provider-event reason attribution on an
 * outreach message insert. Returns null when status is not a suppression
 * event status, or when a non-empty last_error value is present for those
 * statuses.
 */
export function validateOutreachMessageSuppressionErrorEvidence(input: {
  status?: OutreachMessageSuppressionErrorStatus | string | null;
  lastError?: string | null;
}): string | null {
  if (!requiresEventReason(input.status)) {
    return null;
  }
  if (!hasText(input.lastError)) {
    return "missing_last_error";
  }
  return null;
}
