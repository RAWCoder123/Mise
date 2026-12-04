/**
 * Structural audit evidence for outreach event provider_event_id identity
 * keys.
 *
 * On current main, `public.outreach_events.provider_event_id` is NOT NULL
 * unique text with no length or trim CHECK. Leading/trailing whitespace and
 * whitespace-only values are therefore accepted on every explicit
 * insert/update path. The unique constraint on `provider_event_id` can invent
 * a padded twin beside an unpadded Svix webhook event id.
 *
 * Hosted outreach-webhook persists the verified Svix `svix-id` header as
 * `provider_event_id` and treats unique violations (23505) as successful
 * replays. Trusted direct service_role inserts/updates, fixtures, and future
 * writers can stamp padding and invent a parallel webhook identity beside a
 * clean delivery-event row. Svix replay dedupe can then miss the forged twin
 * and re-apply outbound side effects under a second event identity.
 *
 * This tip only fails closed when the identity key retains leading/trailing
 * whitespace. Length and charset bounds stay with the open ASCII-C locale
 * pin (#469) when it lands. Edge outreach-webhook writers are not rewritten.
 */

/**
 * Domain rejection reason for a padded outreach event provider event id.
 * Returns null when the value is already trimmed.
 */
export function validateOutreachEventProviderEventIdEvidence(input: {
  providerEventId: string;
}): string | null {
  if (input.providerEventId !== input.providerEventId.trim()) {
    return "invalid_provider_event_id_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit outreach event provider event id is padded.
 * Matches the hosted DB tip exception shape.
 */
export function assertOutreachEventProviderEventId(
  providerEventId: string
): string {
  const evidence = validateOutreachEventProviderEventIdEvidence({
    providerEventId
  });
  if (evidence) {
    throw new Error("Outreach event provider event id must be unpadded");
  }
  return providerEventId;
}
