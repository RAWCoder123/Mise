/**
 * Structural audit evidence for outreach message provider identity on
 * suppressed terminal status.
 *
 * `public.outreach_messages.provider_message_id` is nullable because draft /
 * approved / sending / failed / send_unknown / cancelled rows legitimately
 * leave it null until a later send UPDATE stamps the provider identity (and
 * some of those statuses never receive a provider id). Soft table constraints
 * do not require `provider_message_id` when `status` claims `suppressed`.
 * Tip #1352 closes null / blank `provider_message_id` on sent / delivered
 * INSERT only. Tip #1353 closes null / blank `provider_message_id` on
 * bounced / complained INSERT only. Tips #1341 / ready #1666 / #1342 /
 * #1355 / ready #1680 close last_event_at / last_error / sent_at /
 * approved_at on suppressed INSERT paths; provider-identity inserts for
 * suppressed remain unconstrained on current main and on those tips.
 *
 * A provider suppression event implies the message was previously accepted
 * for delivery and carries a durable provider message id. Hosted send stamps
 * `provider_message_id` together with `status = 'sent'`. The outreach webhook
 * finds the row by `provider_message_id` before UPDATEing into `suppressed`
 * for `email.suppressed` → `provider_suppression`, so real webhook paths
 * always retain that identity. Authenticated client DML is already revoked;
 * service_role retains INSERT and can still mint `suppressed` rows with
 * `provider_message_id` null or blank after trim — a terminal provider claim
 * that audit analysis cannot place onto a provider acceptance.
 *
 * This tip fails closed on INSERT when status claims `suppressed` without a
 * non-empty `provider_message_id` after trim. It does not restore a
 * table-level NOT NULL / status-implies-provider-id CHECK (that would expand
 * beyond this INSERT-only tip boundary and block legitimate draft / failure /
 * cancelled / bounce / complaint rows owned by sibling tips), rewrite
 * outreach-agent / outreach-webhook writers, or require a provider id when
 * status is still draft / approved / sending / sent / delivered / failed /
 * send_unknown / bounced / complained / cancelled. Orthogonal to tip stacks
 * through #1680, including outreach message provider_message_id on
 * sent/delivered (#1352) and bounce/complaint (#1353), suppressed
 * last_event_at (#1341 / ready #1666) / last_error (#1342) / sent_at
 * (#1355) / approved_at (#1356 / ready #1680), cancelled last_error
 * (#1357 / ready #1678), failed last_error (#1326 / ready #1661), and
 * openai model_name (#1359 / ready #1679). Soft contested merge: fail
 * fixtures stamp `sent_at`, `approved_at`, `last_event_at`, and non-blank
 * `last_error` so #1355 / #1680 / #1341 / #1342 / #1666 do not shadow this
 * tip's exact error; failed leave-alone stamps `last_error` and
 * `last_event_at` for #1326 / #1661 / #1341 / #1666; cancelled leave-alone
 * stamps `last_error` for #1357 / #1678; #1355 / #1680 / #1341 / #1342
 * suppressed leave-alone or success fixtures that omit `provider_message_id`
 * need the provider id once this lands. Leave bounced / complained without
 * `provider_message_id` under #1353. Leave cancelled / failed /
 * send_unknown alone — those statuses may never carry a provider id on
 * every path. Leave sent / delivered under #1352. Leave
 * deterministic_fallback openai model_name alone under #1679.
 */

export type OutreachMessageSuppressedProviderIdStatus =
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
  return status === "suppressed";
}

/**
 * Domain rejection reason for missing provider message identity on a
 * suppressed outreach message insert. Returns null when status is not
 * suppressed, or when a non-empty provider_message_id value is present for
 * that status.
 */
export function validateOutreachMessageSuppressedProviderIdEvidence(input: {
  status?: OutreachMessageSuppressedProviderIdStatus | string | null;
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
