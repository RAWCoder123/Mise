/**
 * Structural audit evidence for outreach message idempotency_key identity
 * keys.
 *
 * On current main, `public.outreach_messages.idempotency_key` is NOT NULL
 * unique text with a clean column-default mint (`outreach_` + hex uuid) and
 * no length or trim CHECK. Leading/trailing whitespace and whitespace-only
 * values are therefore accepted on every explicit insert/update path. The
 * unique constraint on `idempotency_key` can invent a padded twin beside an
 * unpadded Resend Idempotency-Key row.
 *
 * Hosted outreach-agent reads the stored key and forwards it as the Resend
 * `Idempotency-Key` header without btrim. Trusted direct service_role
 * inserts/updates, fixtures, and future writers can stamp padding and invent
 * a parallel send identity beside a clean draft/sent row. Resend send
 * dedupe and replay can then miss the forged twin or collide on conflict.
 *
 * This tip only fails closed when the identity key retains leading/trailing
 * whitespace. Length and charset bounds stay with the open ASCII-C locale
 * pin (#471) when it lands. Edge outreach-agent writers are not rewritten.
 */

/**
 * Domain rejection reason for a padded outreach message idempotency key.
 * Returns null when the value is already trimmed.
 */
export function validateOutreachMessageIdempotencyKeyEvidence(input: {
  idempotencyKey: string;
}): string | null {
  if (input.idempotencyKey !== input.idempotencyKey.trim()) {
    return "invalid_idempotency_key_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit outreach message idempotency key is padded.
 * Matches the hosted DB tip exception shape.
 */
export function assertOutreachMessageIdempotencyKey(
  idempotencyKey: string
): string {
  const evidence = validateOutreachMessageIdempotencyKeyEvidence({
    idempotencyKey
  });
  if (evidence) {
    throw new Error("Outreach message idempotency key must be unpadded");
  }
  return idempotencyKey;
}
