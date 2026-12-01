/**
 * Structural audit evidence for Square credential merchant_id identity keys.
 *
 * On current main, `private.square_credentials.merchant_id` is NOT NULL and
 * bounded only by `length(...) between 1 and 128`. That CHECK accepts
 * leading/trailing whitespace and whitespace-only values of length 1–128. The
 * unique index on `merchant_id` therefore accepts a padded twin beside an
 * unpadded OAuth-completed row. Hosted OAuth complete
 * (`private.service_complete_square_oauth`) validates length but does not
 * btrim before INSERT/UPDATE. Webhook merchant resolution compares exact
 * equality (`merchant_id = p_merchant_id`), so a padded stored merchant id and
 * a trimmed webhook merchant id diverge. Trusted direct service_role
 * inserts/updates, fixtures, and future writers can still stamp padding and
 * invent a parallel Square merchant identity beside a clean OAuth credential.
 *
 * This tip only fails closed when merchant_id retains leading/trailing
 * whitespace. Length bounds stay with the existing CHECK / ASCII-C pins
 * (#460 / #944). OAuth complete and webhook resolve RPCs are not rewritten.
 */

/**
 * Domain rejection reason for a padded Square merchant id.
 * Returns null when the value is already trimmed.
 */
export function validateSquareMerchantIdEvidence(input: {
  merchantId: string;
}): string | null {
  if (input.merchantId !== input.merchantId.trim()) {
    return "invalid_merchant_id_shape";
  }
  return null;
}

/**
 * Fail closed when a Square merchant id is padded. Matches the hosted DB tip
 * exception shape.
 */
export function assertSquareMerchantId(merchantId: string): string {
  const evidence = validateSquareMerchantIdEvidence({ merchantId });
  if (evidence) {
    throw new Error("Square credential merchant id must be unpadded");
  }
  return merchantId;
}
