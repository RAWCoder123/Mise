/**
 * Structural audit evidence for outreach message provider identity on bounce
 * and complaint terminal statuses.
 *
 * `public.outreach_messages.provider_message_id` is nullable because draft /
 * approved / sending / failed / send_unknown / suppressed / cancelled rows
 * legitimately leave it null until a later send UPDATE stamps the provider
 * identity (and some of those statuses never receive a provider id). Soft
 * table constraints do not require `provider_message_id` when `status`
 * claims `bounced` or `complained`. Tip #1352 closes null / blank
 * `provider_message_id` on sent / delivered INSERT only. Tips #1341 / #1342 /
 * #1350 / #1351 close last_event_at / last_error / sent_at / approved_at on
 * bounce / complaint INSERT paths; provider-identity inserts for bounce and
 * complaint remain unconstrained on current main and on those tips.
 *
 * A bounce or spam complaint from the provider implies the message was
 * previously accepted for delivery and carries a durable provider message
 * id. Hosted send stamps `provider_message_id` together with `status =
 * 'sent'`. The outreach webhook finds the row by `provider_message_id`
 * before UPDATEing into `bounced` / `complained`, so real webhook paths
 * always retain that identity. Authenticated client DML is already revoked;
 * service_role retains INSERT and can still mint `bounced` / `complained`
 * rows with `provider_message_id` null or blank after trim — a terminal
 * provider claim that audit analysis cannot place onto a provider
 * acceptance.
 *
 * This tip fails closed on INSERT when status claims `bounced` or
 * `complained` without a non-empty `provider_message_id` after trim. It does
 * not restore a table-level NOT NULL / status-implies-provider-id CHECK
 * (that would expand beyond this INSERT-only tip boundary and block
 * legitimate draft / failure / cancelled / suppressed rows), rewrite
 * outreach-agent / outreach-webhook writers, or require a provider id when
 * status is still draft / approved / sending / sent / delivered / failed /
 * send_unknown / suppressed / cancelled. Orthogonal to tip stacks
 * #1263–#1352, including outreach message provider_message_id on
 * sent/delivered (#1352), bounce/complaint sent_at (#1350), approved_at
 * (#1351), last_event_at (#1341), and last_error (#1342). Soft contested
 * merge: fail fixtures stamp `sent_at`, `approved_at`, `last_event_at`, and
 * non-blank `last_error` so #1350 / #1351 / #1341 / #1342 do not shadow this
 * tip's exact error; #1350 / #1351 / #1341 / #1342 bounce / complaint
 * success fixtures that omit `provider_message_id` need the provider id once
 * this lands. Leave suppressed / cancelled / failed / send_unknown alone —
 * those statuses may never carry a provider id on every path. Leave
 * sent / delivered without `provider_message_id` under #1352.
 */

export type OutreachMessageBounceProviderIdStatus =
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
  return status === "bounced" || status === "complained";
}

/**
 * Domain rejection reason for missing provider message identity on a bounced
 * or complained outreach message insert. Returns null when status is not
 * bounced/complained, or when a non-empty provider_message_id value is
 * present for those statuses.
 */
export function validateOutreachMessageBounceProviderIdEvidence(input: {
  status?: OutreachMessageBounceProviderIdStatus | string | null;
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
