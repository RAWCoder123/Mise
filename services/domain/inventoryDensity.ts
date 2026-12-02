import type { ItemDensity } from "./operationalMapping";

export type DensityVerificationStatus = "draft" | "verified" | "rejected" | "expired";

const MAX_GRAMS_PER_MILLILITER = 100;

/**
 * Density unlocks mass↔volume recipe conversion. It only applies to inventory
 * items whose verified canonical dimension is grams or milliliters.
 */
export function densityAppliesToCanonicalUnit(
  canonicalUnit: string | null | undefined
): canonicalUnit is "g" | "ml" {
  return canonicalUnit === "g" || canonicalUnit === "ml";
}

export function isDensityReady(item: {
  grams_per_milliliter?: number | null;
  density_verification_status?: string | null;
  canonical_unit?: string | null;
  canonical_unit_verification_status?: string | null;
}): boolean {
  if (item.canonical_unit_verification_status !== "verified") return false;
  if (!densityAppliesToCanonicalUnit(item.canonical_unit)) return false;
  return (
    item.density_verification_status === "verified" &&
    Number.isFinite(item.grams_per_milliliter) &&
    (item.grams_per_milliliter ?? 0) > 0
  );
}

/** Returns verified density for conversion callers; otherwise undefined. */
export function itemDensityFromInventoryItem(item: {
  grams_per_milliliter?: number | null;
  density_verification_status?: string | null;
  canonical_unit?: string | null;
  canonical_unit_verification_status?: string | null;
}): ItemDensity | undefined {
  if (!isDensityReady(item)) return undefined;
  return {
    gramsPerMilliliter: Number(item.grams_per_milliliter),
    verified: true
  };
}

export function assertDensityVerificationInput(gramsPerMilliliter: unknown): number {
  const value = Number(gramsPerMilliliter);
  if (!Number.isFinite(value) || value <= 0 || value > MAX_GRAMS_PER_MILLILITER) {
    throw new Error("Density must be a positive grams-per-milliliter value at most 100");
  }
  return value;
}
