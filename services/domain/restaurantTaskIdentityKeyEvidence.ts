/**
 * Structural audit evidence for restaurant task identity keys.
 *
 * Hosted `public.create_restaurant_task` already trims `p_client_task_id` and
 * nullif-trims `p_source_reference` before insert. On current main, every other
 * insert path (service_role direct inserts, future writers) can still stamp
 * leading/trailing whitespace onto those identity columns.
 *
 * The existing length(trim(...)) CHECKs accept padded non-empty values, so the
 * unique index on `(restaurant_id, client_task_id)` invents a parallel identity
 * beside the trimmed RPC row. Present `source_reference` padding invents a
 * parallel provenance label beside null / the trimmed reference.
 *
 * This tip fails closed when `client_task_id` retains leading/trailing
 * whitespace, or when `source_reference` is present but blank after trim or
 * padded. Blank and whitespace-only `client_task_id` remain owned by
 * `requiredText` / the existing length CHECK. Length bounds, COLLATE/ASCII-C
 * pins, and inventory padded identity tips stay with their own PRs.
 */

/**
 * Domain rejection reason for a padded client task id.
 * Returns null when the value is already trimmed (blankness is separate).
 */
export function validateClientTaskIdEvidence(input: {
  clientTaskId: string;
}): string | null {
  if (input.clientTaskId !== input.clientTaskId.trim()) {
    return "invalid_client_task_id_shape";
  }
  return null;
}

/**
 * Domain rejection reason for blank or padded task source references.
 * Returns null when the reference is absent or already trimmed non-empty.
 */
export function validateRestaurantTaskSourceReferenceEvidence(input: {
  sourceReference: string | null | undefined;
}): string | null {
  if (input.sourceReference == null || input.sourceReference === "") {
    return null;
  }
  const trimmed = input.sourceReference.trim();
  if (trimmed === "" || input.sourceReference !== trimmed) {
    return "invalid_source_reference_shape";
  }
  return null;
}
