/**
 * Structural audit evidence for outreach message provider identity on sent
 * and delivered terminal statuses.
 *
 * `public.outreach_messages.provider_message_id` is nullable because draft /
 * approved / sending / failed / send_unknown / bounced / complained /
 * suppressed / cancelled rows legitimately leave it null until a later send
 * UPDATE stamps the provider identity (and some of those statuses never
 * receive a provider id). Soft table constraints do not require
 * `provider_message_id` when `status` claims `sent` or `delivered`. Tip
 * #1328 closes null `sent_at` on sent / delivered INSERT only; tip #1337
 * closes null `approved_at` on sent / delivered INSERT only; tip #1341
 * closes null `last_event_at` on delivered (and other webhook-terminal)
 * INSERT paths. Provider-identity inserts for sent and delivered remain
 * unconstrained on current main and on those tips.
 *
 * A sent or delivered claim implies the provider accepted the message and
 * returned a durable message id. Hosted send stamps `provider_message_id`
 * together with `status = 'sent'` and `sent_at`. Webhook UPDATEs into
 * `delivered` preserve the prior provider id. Authenticated client DML is
 * already revoked; service_role retains INSERT and can still mint `sent` /
 * `delivered` rows with `provider_message_id` null or blank after trim — a
 * terminal send claim that audit analysis cannot place onto a provider
 * acceptance.
 *
 * This tip fails closed on INSERT when status claims `sent` or `delivered`
 * without a non-empty `provider_message_id` after trim. It does not restore
 * a table-level NOT NULL / status-implies-provider-id CHECK (that would
 * expand beyond this INSERT-only tip boundary and block legitimate draft /
 * failure / cancelled rows), rewrite outreach-agent / outreach-webhook
 * writers, or require a provider id when status is still draft / approved /
 * sending / failed / send_unknown / bounced / complained / suppressed /
 * cancelled. Orthogonal to tip stacks #1263–#1351, including outreach
 * message sent_at (#1328), approved_at on sent/delivered (#1337), and
 * last_event_at on webhook-terminal statuses (#1341). Soft contested merge:
 * fail fixtures stamp `sent_at`, `approved_at`, and (for delivered)
 * `last_event_at` so #1328 / #1337 / #1341 do not shadow this tip's exact
 * error; #1328 / #1337 / #1341 / #1351 sent / delivered success fixtures
 * that omit `provider_message_id` need the provider id once this lands.
 * Leave bounce / complaint / failure / suppression alone — those statuses
 * may never carry a provider id on every path.
 */

export type OutreachMessageProviderIdStatus =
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

function hasProviderMessageId(value: string | null | undefined): boolean {
  return typeof value === "string" && Boolean(value.trim());
}

function requiresProviderMessageId(status: string | null | undefined): boolean {
  return status === "sent" || status === "delivered";
}

/**
 * Domain rejection reason for missing provider message identity on a sent or
 * delivered outreach message insert. Returns null when status is not
 * sent/delivered, or when a non-empty provider_message_id value is present
 * for those statuses.
 */
export function validateOutreachMessageProviderIdEvidence(input: {
  status?: OutreachMessageProviderIdStatus | string | null;
  providerMessageId?: string | null;
}): string | null {
  if (!requiresProviderMessageId(input.status)) {
    return null;
  }
  if (!hasProviderMessageId(input.providerMessageId)) {
    return "missing_provider_message_id";
  }
  return null;
}
