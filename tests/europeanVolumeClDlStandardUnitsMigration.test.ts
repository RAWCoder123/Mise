import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "../services/domain/inventoryUnits";
import {
  EUROPEAN_VOLUME_STANDARD_UNITS,
  normalizeOperationalQuantity
} from "../services/domain/operationalMapping";
import { normalizeInventoryItem } from "../services/miseValidation";
import type { InventoryItem } from "../types/mise";

const migration = readFileSync(
  new URL("../supabase/migrations/20261203020000_european_volume_cl_dl_standard_units.sql", import.meta.url),
  "utf8"
);
const operationalMapping = readFileSync(
  new URL("../services/domain/operationalMapping.ts", import.meta.url),
  "utf8"
);
const inventoryUnits = readFileSync(
  new URL("../services/domain/inventoryUnits.ts", import.meta.url),
  "utf8"
);

const CENTILITER_ALIASES = [
  "cl",
  "centiliter",
  "centiliters",
  "centilitre",
  "centilitres"
] as const;
const DECILITER_ALIASES = [
  "dl",
  "deciliter",
  "deciliters",
  "decilitre",
  "decilitres"
] as const;
const EUROPEAN_VOLUME_ALIASES = [...CENTILITER_ALIASES, ...DECILITER_ALIASES] as const;
const CL_ML = 10;
const DL_ML = 100;

function item(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "item-1",
    restaurant_id: "restaurant-a",
    item_name: "House red wine",
    category: "Beverage",
    unit: "cl",
    current_quantity: 10,
    par_level: 20,
    reorder_threshold: 5,
    estimated_unit_cost: 4,
    supplier_id: "10000000-0000-4000-8000-000000000008",
    supplier_name: "Supplier A",
    last_updated: "2026-07-26T10:00:00.000Z",
    ...overrides
  };
}

test("SQL and TypeScript admit the same European volume aliases", () => {
  for (const unit of CENTILITER_ALIASES) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'ml'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 10\\b`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(`${unit}:\\s*\\{\\s*multiplier:\\s*10,\\s*unit:\\s*"ml"`),
      `TypeScript DIRECT_UNITS missing for ${unit}`
    );
  }

  for (const unit of DECILITER_ALIASES) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'ml'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 100\\b`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(`${unit}:\\s*\\{\\s*multiplier:\\s*100,\\s*unit:\\s*"ml"`),
      `TypeScript DIRECT_UNITS missing for ${unit}`
    );
  }

  assert.deepEqual(
    [...EUROPEAN_VOLUME_STANDARD_UNITS].sort(),
    [...EUROPEAN_VOLUME_ALIASES].sort()
  );
});

test("migration normalizes keys, retains prior vocabulary, and backfills draft rows only", () => {
  assert.match(
    migration,
    /create or replace function private\.normalize_standard_unit_key\(p_unit text\)/
  );
  assert.match(migration, /replace\(coalesce\(p_unit, ''\), '\.', ''\)/);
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
    /select case private\.normalize_standard_unit_key\(p_unit\)/
  );
  assert.equal(
    (migration.match(/select case private\.normalize_standard_unit_key\(p_unit\)/g) ?? []).length,
    2
  );
  for (const unit of [
    "cup",
    "pint",
    "quart",
    "gallon",
    "litre",
    "units",
    "piece",
    "pcs",
    "floz",
    "fluidounce",
    "gm",
    "kilo",
    "tbs",
    "tbl",
    "cc",
    "cm3",
    "mg",
    "milligram",
    "milligrams",
    "ts",
    "tspn"
  ] as const) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then`),
      `retained vocabulary missing for ${unit}`
    );
  }
  assert.match(
    migration,
    /revoke all on function private\.normalize_standard_unit_key\(text\)/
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
  assert.doesNotMatch(
    migration,
    /grant[^;]*normalize_standard_unit_key[^;]*to authenticated/i
  );
});

test("TypeScript normalizes European volumes onto the cl/dl → ml standards", () => {
  for (const unit of CENTILITER_ALIASES) {
    assert.deepEqual(
      normalizeOperationalQuantity({ quantity: 1, unit }),
      {
        ok: true,
        quantity: CL_ML,
        unit: "ml",
        blockers: []
      },
      `${unit} should normalize to ${CL_ML} ml`
    );
    assert.equal(canonicalInventoryUnit(unit), "cl");
  }

  for (const unit of DECILITER_ALIASES) {
    assert.deepEqual(
      normalizeOperationalQuantity({ quantity: 1, unit }),
      {
        ok: true,
        quantity: DL_ML,
        unit: "ml",
        blockers: []
      },
      `${unit} should normalize to ${DL_ML} ml`
    );
    assert.equal(canonicalInventoryUnit(unit), "dl");
  }

  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "cl" }), {
    ok: true,
    quantity: CL_ML * 2,
    unit: "ml",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "dl." }), {
    ok: true,
    quantity: DL_ML * 2,
    unit: "ml",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 3, unit: "centilitre" }), {
    ok: true,
    quantity: CL_ML * 3,
    unit: "ml",
    blockers: []
  });

  assert.equal(inventoryUnitsAreCompatible("cl", "centiliter"), true);
  assert.equal(inventoryUnitsAreCompatible("dl", "decilitre"), true);
  assert.equal(inventoryUnitsAreCompatible("cl.", "centiliters"), true);
  assert.equal(inventoryUnitsAreCompatible("dl.", "deciliters"), true);
  assert.equal(inventoryUnitsAreCompatible("cl", "dl"), false);
  assert.equal(inventoryUnitsAreCompatible("cl", "ml"), false);
  assert.equal(inventoryUnitsAreCompatible("dl", "l"), false);
  assert.equal(canonicalInventoryUnit("case"), "case");
  assert.match(inventoryUnits, /cl:\s*"cl"/);
  assert.match(inventoryUnits, /centiliter:\s*"cl"/);
  assert.match(inventoryUnits, /dl:\s*"dl"/);
  assert.match(inventoryUnits, /decilitre:\s*"dl"/);
});

test("client inventory shape verifies European volume alias units", () => {
  const cl = normalizeInventoryItem(item({ unit: "cl" }));
  assert.equal(cl.canonical_unit, "ml");
  assert.equal(cl.canonical_quantity_per_unit, CL_ML);
  assert.equal(cl.canonical_unit_verification_status, "verified");

  const dl = normalizeInventoryItem(item({ unit: "dl", item_name: "Cream" }));
  assert.equal(dl.canonical_unit, "ml");
  assert.equal(dl.canonical_quantity_per_unit, DL_ML);
  assert.equal(dl.canonical_unit_verification_status, "verified");

  const dotted = normalizeInventoryItem(item({ unit: "cl.", item_name: "Sparkling water" }));
  assert.equal(dotted.canonical_unit, "ml");
  assert.equal(dotted.canonical_quantity_per_unit, CL_ML);
  assert.equal(dotted.canonical_unit_verification_status, "verified");

  const british = normalizeInventoryItem(
    item({ unit: "centilitres", item_name: "Prosecco" })
  );
  assert.equal(british.canonical_unit, "ml");
  assert.equal(british.canonical_quantity_per_unit, CL_ML);
  assert.equal(british.canonical_unit_verification_status, "verified");

  const pack = normalizeInventoryItem(item({ unit: "case" }));
  assert.equal(pack.canonical_unit, null);
  assert.equal(pack.canonical_unit_verification_status, "draft");
});
