/**
 * Structural audit evidence for modifier recipe adjustment identity keys.
 *
 * On current main, `modifier_recipe_adjustments.external_modifier_id` is NOT
 * NULL and participates in the unique index
 * `(restaurant_id, recipe_version_id, external_modifier_id, inventory_item_id)`.
 * There is no trim-equality CHECK today. Authenticated clients hold SELECT
 * only; service_role holds ALL. There is no hosted application writer that
 * inserts modifier recipe adjustments yet, so every insert path is a trusted
 * direct service_role / fixture / future-writer path that can still stamp
 * leading or trailing whitespace onto that identity column.
 *
 * Padded non-empty values therefore invent a parallel unique identity beside
 * the unpadded row for the same recipe version and inventory item. POS sale
 * modifier → recipe adjustment resolution that assumes one provider modifier
 * identity can then miss the forged twin or collide on replay.
 *
 * This tip only fails closed when the identity key retains leading/trailing
 * whitespace. Blank and whitespace-only values remain owned by NOT NULL /
 * application writers. Soft-null / ASCII-C tips on adjacent recipe tables stay
 * with their own PRs.
 */

/**
 * Domain rejection reason for a padded external modifier id.
 * Returns null when the value is already trimmed (blankness is separate).
 */
export function validateModifierRecipeExternalModifierIdEvidence(input: {
  externalModifierId: string;
}): string | null {
  if (input.externalModifierId !== input.externalModifierId.trim()) {
    return "invalid_external_modifier_id_shape";
  }
  return null;
}

/**
 * Fail closed when an explicit modifier recipe adjustment identity key is
 * blank or padded. Matches the hosted DB tip exception shape for
 * domain/future writers.
 */
export function assertModifierRecipeExternalModifierId(
  externalModifierId: string
): string {
  if (!externalModifierId.trim()) {
    throw new Error(
      "Modifier recipe adjustments require an external modifier id."
    );
  }
  const evidence = validateModifierRecipeExternalModifierIdEvidence({
    externalModifierId
  });
  if (evidence) {
    throw new Error(
      "modifier recipe adjustment external modifier id must be non-blank and unpadded"
    );
  }
  return externalModifierId;
}
