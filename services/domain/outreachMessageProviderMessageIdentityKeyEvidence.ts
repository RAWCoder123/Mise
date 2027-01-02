/**
 * Structural audit evidence for outreach message provider_message_id
 * identity keys.
 *
 * On current main, `public.outreach_messages.provider_message_id` is nullable
 * unique text with no length or trim CHECK. Leading/trailing whitespace and
 * whitespace-only values are therefore accepted. The unique constraint /
 * partial unique index on `provider_message_id` can invent a padded twin
 * beside an unpadded Resend-accepted row.
 *
 * Hosted outreach-agent stamps `providerPayload.id` without btrim after a
 * successful Resend send. Outreach-webhook resolves messages with exact
 * equality (`.eq("provider_message_id", providerMessageId)`), so a padded
 * stored Resend id and a trimmed webhook id diverge. Trusted direct
 * service_role inserts/updates, fixtures, and future writers can stamp
 * padding and invent a parallel Resend message identity beside a clean send
 * row. Webhook delivery continuity and message↔event join can then miss the
 * forged twin or collide on conflict.
 *
 * This tip only fails closed when a non-null provider_message_id retains
 * leading/trailing whitespace. Null remains a valid draft/unsent state.
 * Length and cntrl bounds stay with the open ASCII-C locale pin (#470) when
 * it lands. Edge outreach-agent / outreach-webhook writers are not rewritten.
 */

/**
 * Domain rejection reason for a padded outreach message provider message id.
 * Returns null when the value is null or already trimmed.
 */
export function validateOutreachMessageProviderMessageIdEvidence(input: {
  providerMessageId: string | null;
}): string | null {
  if (input.providerMessageId == null) return null;
  if (input.providerMessageId !== input.providerMessageId.trim()) {
    return "invalid_provider_message_id_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit outreach message provider message id is
 * padded. Null remains valid. Matches the hosted DB tip exception shape.
 */
export function assertOutreachMessageProviderMessageId(
  providerMessageId: string | null
): string | null {
  const evidence = validateOutreachMessageProviderMessageIdEvidence({
    providerMessageId
  });
  if (evidence) {
    throw new Error("Outreach message provider message id must be unpadded");
  }
  return providerMessageId;
}
