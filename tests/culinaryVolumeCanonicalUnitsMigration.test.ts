import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { CULINARY_VOLUME_STANDARD_UNITS } from "../services/domain/operationalMapping";
import { canonicalInventoryUnit } from "../services/domain/inventoryUnits";

const migration = readFileSync(
  new URL(
    "../supabase/migrations/20261202170000_culinary_volume_canonical_units.sql",
    import.meta.url
  ),
  "utf8"
);
const operationalMapping = readFileSync(
  new URL("../services/domain/operationalMapping.ts", import.meta.url),
  "utf8"
);

const EXPECTED_QUANTITIES: Readonly<Record<(typeof CULINARY_VOLUME_STANDARD_UNITS)[number], number>> =
  {
    millilitre: 1,
    millilitres: 1,
    litre: 1000,
    litres: 1000,
    cup: 236.5882365,
    cups: 236.5882365,
    pint: 473.176473,
    pints: 473.176473,
    quart: 946.352946,
    quarts: 946.352946,
    gallon: 3785.411784,
    gallons: 3785.411784,
    gal: 3785.411784,
    gals: 3785.411784
  };

test("SQL and TypeScript admit the same culinary volume standards", () => {
  for (const unit of CULINARY_VOLUME_STANDARD_UNITS) {
    const quantity = EXPECTED_QUANTITIES[unit];
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'ml'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then ${quantity}`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(`${unit}:\\s*\\{\\s*multiplier:\\s*${quantity},\\s*unit:\\s*"ml"`),
      `TypeScript DIRECT_UNITS missing for ${unit}`
    );
  }
});

test("migration replaces both standard-unit functions and backfills draft rows only", () => {
  assert.match(
    migration,
    /create or replace function private\.canonical_unit_for_standard_unit\(p_unit text\)/
  );
  assert.match(
    migration,
    /create or replace function private\.canonical_quantity_per_standard_unit\(p_unit text\)/
  );
  assert.match(
    migration,
    /revoke all on function private\.canonical_unit_for_standard_unit\(text\)/
  );
  assert.match(
    migration,
    /revoke all on function private\.canonical_quantity_per_standard_unit\(text\)/
  );
  assert.match(
    migration,
    /canonical_unit_verification_status is distinct from 'verified'[\s\S]*or item\.canonical_unit is null[\s\S]*or item\.canonical_quantity_per_unit is null/
  );
  assert.doesNotMatch(migration, /drop function private\.canonical_unit_for_standard_unit/i);
  assert.doesNotMatch(migration, /grant[^;]*canonical_unit_for_standard_unit[^;]*to authenticated/i);
});

test("inventory unit aliases collapse culinary plurals without inventing pack identity", () => {
  assert.equal(canonicalInventoryUnit("cups"), "cup");
  assert.equal(canonicalInventoryUnit("pints"), "pint");
  assert.equal(canonicalInventoryUnit("quarts"), "quart");
  assert.equal(canonicalInventoryUnit("gallons"), "gallon");
  assert.equal(canonicalInventoryUnit("gal"), "gallon");
  assert.equal(canonicalInventoryUnit("litres"), "l");
  assert.equal(canonicalInventoryUnit("case"), "case");
});
