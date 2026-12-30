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
 * #1328 / ready #1663 closes null `sent_at` on sent / delivered INSERT
 * only; tip #1337 / ready #1665 closes null `approved_at` on sent /
 * delivered INSERT only; tip #1341 / ready #1666 closes null
 * `last_event_at` on delivered (and other webhook-terminal) INSERT paths.
 * Tip #1353 / ready #1682 closes null / blank `provider_message_id` on
 * bounced / complained INSERT only; tip #1354 / ready #1681 closes null /
 * blank `provider_message_id` on suppressed INSERT only. Provider-identity
 * inserts for sent and delivered remain unconstrained on current main and
 * on those tips.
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
 * failure / cancelled / suppressed rows owned by sibling tips), rewrite
 * outreach-agent / outreach-webhook writers, or require a provider id when
 * status is still draft / approved / sending / failed / send_unknown /
 * bounced / complained / suppressed / cancelled. Soft-seq onto tip #1774 /
 * ready #1682. Orthogonal to tip stacks through #1774, including outreach
 * message provider_message_id on bounce/complaint (#1353 / ready #1682 /
 * soft-seq #1774) and suppressed (#1354 / ready #1681), bounce/complaint
 * sent_at (#1350 / ready #1686 / soft-seq #1773), sent_at (#1328 / ready
 * #1663), approved_at on sent/delivered (#1337 / ready #1665),
 * last_event_at (#1341 / ready #1666), failed last_error (#1326 / ready
 * #1661), cancelled last_error (#1357 / ready #1678), suppressed sent_at
 * (#1355) / approved_at (#1356 / ready #1680), and openai model_name
 * (#1359 / ready #1679). Soft contested merge: fail fixtures stamp
 * `sent_at`, `approved_at`, and (for delivered) `last_event_at` so #1328 /
 * #1663 / #1337 / #1665 / #1341 / #1666 do not shadow this tip's exact
 * error; failed leave-alone stamps `last_error` and `last_event_at` for
 * #1326 / #1661 / #1341 / #1666; send_unknown leave-alone stamps
 * `last_error` for #1326 / #1661. Leave bounced / complained without
 * `provider_message_id` under #1353 / #1682 / soft-seq #1774. Leave
 * suppressed without `provider_message_id` under #1354 / #1681. Leave
 * deterministic_fallback openai `model_name` alone under #1679. UPDATE
 * escapes remain allowed (INSERT-only).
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
