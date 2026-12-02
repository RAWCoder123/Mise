import assert from "node:assert/strict";
import test from "node:test";

import {
  assertDensityVerificationInput,
  isDensityReady,
  itemDensityFromInventoryItem
} from "../services/domain/inventoryDensity";
import {
  convertRecipeQuantityToInventoryUnit,
  inventoryUnitsAreCompatible
} from "../services/domain/inventoryUnits";

test("density readiness requires verified mass or volume canonical unit", () => {
  assert.equal(
    isDensityReady({
      canonical_unit: "g",
      canonical_unit_verification_status: "verified",
      grams_per_milliliter: 0.92,
      density_verification_status: "verified"
    }),
    true
  );
  assert.equal(
    isDensityReady({
      canonical_unit: "each",
      canonical_unit_verification_status: "verified",
      grams_per_milliliter: 1,
      density_verification_status: "verified"
    }),
    false
  );
  assert.equal(
    isDensityReady({
      canonical_unit: "ml",
      canonical_unit_verification_status: "verified",
      grams_per_milliliter: 1,
      density_verification_status: "draft"
    }),
    false
  );
});

test("density input rejects non-positive and oversized values", () => {
  assert.throws(() => assertDensityVerificationInput(0), /positive/i);
  assert.throws(() => assertDensityVerificationInput(101), /100/i);
  assert.equal(assertDensityVerificationInput(0.92), 0.92);
});

test("mass and volume units stay incompatible without verified density", () => {
  assert.equal(inventoryUnitsAreCompatible("lb", "ml"), false);
  assert.equal(
    inventoryUnitsAreCompatible("lb", "ml", { gramsPerMilliliter: 0.92, verified: false }),
    false
  );
  assert.equal(
    inventoryUnitsAreCompatible("lb", "ml", { gramsPerMilliliter: 0.92, verified: true }),
    true
  );
});

test("same-dimension label differences remain fail-closed without density bridging", () => {
  assert.equal(inventoryUnitsAreCompatible("lb", "oz"), false);
  assert.equal(
    inventoryUnitsAreCompatible("lb", "oz", { gramsPerMilliliter: 1, verified: true }),
    false
  );
});

test("verified density converts recipe milliliters into inventory pounds", () => {
  const density = { gramsPerMilliliter: 0.92, verified: true };
  const converted = convertRecipeQuantityToInventoryUnit(1000, "ml", "lb", density);
  assert.ok(converted !== null);
  // 1000 ml * 0.92 g/ml = 920 g; 920 / 453.59237 ≈ 2.028 lb
  assert.ok(Math.abs((converted as number) - 920 / 453.59237) < 1e-9);
});

test("itemDensityFromInventoryItem only returns verified density", () => {
  assert.equal(
    itemDensityFromInventoryItem({
      canonical_unit: "ml",
      canonical_unit_verification_status: "verified",
      grams_per_milliliter: 1.05,
      density_verification_status: "draft"
    }),
    undefined
  );
  assert.deepEqual(
    itemDensityFromInventoryItem({
      canonical_unit: "ml",
      canonical_unit_verification_status: "verified",
      grams_per_milliliter: 1.05,
      density_verification_status: "verified"
    }),
    { gramsPerMilliliter: 1.05, verified: true }
  );
});
