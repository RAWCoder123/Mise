/**
 * Structural audit evidence for outreach event provider_message_id identity
 * keys.
 *
 * On current main, `public.outreach_events.provider_message_id` is nullable
 * text with no length or trim CHECK. Leading/trailing whitespace and
 * whitespace-only values are therefore accepted on every explicit
 * insert/update path. The column is not unique on `outreach_events`, so this
 * is a weaker invent than a unique twin, but padded values still break
 * exact-equality correlation with `public.outreach_messages.provider_message_id`
 * and audit continuity for the Resend message identity carried on each
 * webhook event row.
 *
 * Hosted outreach-webhook persists `readProviderMessageId(data)` (`email_id` /
 * `id`) onto `outreach_events.provider_message_id` without btrim, and resolves
 * messages with exact equality on the same id. Trusted direct service_role
 * inserts/updates, fixtures, and future writers can stamp padding and create
 * an event row whose provider_message_id no longer matches the trimmed
 * message row, so later message↔event joins and operator audits miss.
 *
 * This tip only fails closed when a non-null provider_message_id retains
 * leading/trailing whitespace. Null remains a valid state when the webhook
 * payload has no message id. Length and cntrl bounds stay with the open
 * ASCII-C locale pin (#470) when it lands. Edge outreach-webhook /
 * outreach-agent writers are not rewritten.
 */

/**
 * Domain rejection reason for a padded outreach event provider message id.
 * Returns null when the value is null or already trimmed.
 */
export function validateOutreachEventProviderMessageIdEvidence(input: {
  providerMessageId: string | null;
}): string | null {
  if (input.providerMessageId == null) return null;
  if (input.providerMessageId !== input.providerMessageId.trim()) {
    return "invalid_provider_message_id_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit outreach event provider message id is padded.
 * Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertOutreachEventProviderMessageId(
  providerMessageId: string | null
): string | null {
  const evidence = validateOutreachEventProviderMessageIdEvidence({
    providerMessageId
  });
  if (evidence) {
    throw new Error("Outreach event provider message id must be unpadded");
  }
  return providerMessageId;
}
