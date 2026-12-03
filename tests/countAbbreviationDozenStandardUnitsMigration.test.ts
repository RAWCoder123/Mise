import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "../services/domain/inventoryUnits";
import {
  COUNT_ABBREVIATION_EACH_UNITS,
  DOZEN_EACH_STANDARD_UNITS,
  normalizeOperationalQuantity
} from "../services/domain/operationalMapping";
import { normalizeInventoryItem } from "../services/miseValidation";
import type { InventoryItem } from "../types/mise";

const migration = readFileSync(
  new URL(
    "../supabase/migrations/20261203060000_count_abbreviation_dozen_standard_units.sql",
    import.meta.url
  ),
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
const purchaseLineLedger = readFileSync(
  new URL(
    "../supabase/migrations/20260903120000_mise_004c_purchase_line_ledger.sql",
    import.meta.url
  ),
  "utf8"
);
const purchaseLinesDomain = readFileSync(
  new URL("../services/domain/purchaseLines.ts", import.meta.url),
  "utf8"
);

const COUNT_ABBREVIATIONS = ["ct", "cnt"] as const;
const DOZEN_UNITS = ["dozen", "doz", "dz"] as const;
const DOZEN_EACH = 12;

function item(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "item-1",
    restaurant_id: "restaurant-a",
    item_name: "Dinner rolls",
    category: "Bread",
    unit: "dozen",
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

test("SQL and TypeScript admit the same ct/cnt/dozen counting abbreviations", () => {
  for (const unit of COUNT_ABBREVIATIONS) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'each'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 1\\b`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(`${unit}:\\s*\\{\\s*multiplier:\\s*1,\\s*unit:\\s*"each"`),
      `TypeScript DIRECT_UNITS missing for ${unit}`
    );
  }

  for (const unit of DOZEN_UNITS) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'each'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 12\\b`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(`${unit}:\\s*\\{\\s*multiplier:\\s*12,\\s*unit:\\s*"each"`),
      `TypeScript DIRECT_UNITS missing for ${unit}`
    );
  }

  assert.deepEqual([...COUNT_ABBREVIATION_EACH_UNITS].sort(), [...COUNT_ABBREVIATIONS].sort());
  assert.deepEqual([...DOZEN_EACH_STANDARD_UNITS].sort(), [...DOZEN_UNITS].sort());

  // Labeled evidence: MISE-004C pack vocabulary and counting-unit commentary.
  assert.match(purchaseLineLedger, /\|ct\|/);
  assert.match(purchaseLineLedger, /\|cnt\|/);
  assert.match(purchaseLineLedger, /dozen\|/);
  assert.match(purchaseLineLedger, /\|doz\|/);
  assert.match(purchaseLineLedger, /\|dz\|/);
  assert.match(purchaseLineLedger, /\(each, ct, dozen\)/);
  assert.match(purchaseLinesDomain, /"ct"/);
  assert.match(purchaseLinesDomain, /"cnt"/);
  assert.match(purchaseLinesDomain, /"dozen"/);
  assert.match(purchaseLinesDomain, /"doz"/);
  assert.match(purchaseLinesDomain, /"dz"/);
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
    "gal",
    "gals",
    "pt",
    "pts",
    "qt",
    "qts",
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
    "mgs",
    "ozs",
    "lt",
    "ltr",
    "ts",
    "tspn",
    "cl",
    "centiliter",
    "dl",
    "decilitre",
    "hl",
    "hectoliter",
    "hectolitre"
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

test("TypeScript normalizes ct/cnt onto each and dozen words onto 12 each", () => {
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 3, unit: "ct" }), {
    ok: true,
    quantity: 3,
    unit: "each",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "cnt." }), {
    ok: true,
    quantity: 2,
    unit: "each",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 1, unit: "dozen" }), {
    ok: true,
    quantity: DOZEN_EACH,
    unit: "each",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "doz" }), {
    ok: true,
    quantity: 24,
    unit: "each",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 1, unit: "dz." }), {
    ok: true,
    quantity: DOZEN_EACH,
    unit: "each",
    blockers: []
  });

  // Pack/container words stay fail-closed.
  assert.equal(normalizeOperationalQuantity({ quantity: 1, unit: "case" }).ok, false);
  assert.equal(normalizeOperationalQuantity({ quantity: 1, unit: "cs" }).ok, false);
});

test("inventory unit aliases collapse ct/cnt onto each and dozen shorts onto dozen", () => {
  assert.equal(canonicalInventoryUnit("ct"), "each");
  assert.equal(canonicalInventoryUnit("cnt"), "each");
  assert.equal(canonicalInventoryUnit("CT."), "each");
  assert.equal(inventoryUnitsAreCompatible("ct", "ea"), true);
  assert.equal(inventoryUnitsAreCompatible("cnt", "each"), true);

  assert.equal(canonicalInventoryUnit("dozen"), "dozen");
  assert.equal(canonicalInventoryUnit("doz"), "dozen");
  assert.equal(canonicalInventoryUnit("dz"), "dozen");
  assert.equal(canonicalInventoryUnit("doz."), "dozen");
  assert.equal(inventoryUnitsAreCompatible("doz", "dozen"), true);
  assert.equal(inventoryUnitsAreCompatible("dz", "dz"), true);
  // Dozen must not silently match each — quantity factor lives elsewhere.
  assert.equal(inventoryUnitsAreCompatible("dozen", "each"), false);
  assert.equal(canonicalInventoryUnit("case"), "case");
  assert.match(inventoryUnits, /ct:\s*"each"/);
  assert.match(inventoryUnits, /dozen:\s*"dozen"/);
});

test("normalizeInventoryItem preserves dozen spelling and infers 12 each", () => {
  const normalized = normalizeInventoryItem(item({ unit: "Dozen" }));
  assert.equal(normalized.unit, "Dozen");
  assert.equal(normalized.canonical_unit, "each");
  assert.equal(normalized.canonical_quantity_per_unit, DOZEN_EACH);

  const countAbbrev = normalizeInventoryItem(item({ unit: "ct" }));
  assert.equal(countAbbrev.canonical_unit, "each");
  assert.equal(countAbbrev.canonical_quantity_per_unit, 1);
});
