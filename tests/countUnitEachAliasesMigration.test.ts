import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { COUNT_EACH_STANDARD_UNITS } from "../services/domain/operationalMapping";
import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "../services/domain/inventoryUnits";

const migration = readFileSync(
  new URL("../supabase/migrations/20261202180000_count_unit_each_aliases.sql", import.meta.url),
  "utf8"
);
const operationalMapping = readFileSync(
  new URL("../services/domain/operationalMapping.ts", import.meta.url),
  "utf8"
);

test("SQL and TypeScript admit the same count-unit each aliases", () => {
  for (const unit of COUNT_EACH_STANDARD_UNITS) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'each'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 1`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(`${unit}:\\s*\\{\\s*multiplier:\\s*1,\\s*unit:\\s*"each"`),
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

test("inventory unit aliases collapse count labels onto each without inventing pack identity", () => {
  assert.equal(canonicalInventoryUnit("units"), "each");
  assert.equal(canonicalInventoryUnit("piece"), "each");
  assert.equal(canonicalInventoryUnit("pieces"), "each");
  assert.equal(canonicalInventoryUnit("pc"), "each");
  assert.equal(canonicalInventoryUnit("pcs"), "each");
  assert.equal(inventoryUnitsAreCompatible("units", "ea"), true);
  assert.equal(inventoryUnitsAreCompatible("pcs", "each"), true);
  assert.equal(canonicalInventoryUnit("case"), "case");
});
