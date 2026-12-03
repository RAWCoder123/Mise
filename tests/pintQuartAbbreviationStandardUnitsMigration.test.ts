import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { canonicalInventoryUnit, inventoryUnitsAreCompatible } from "../services/domain/inventoryUnits";
import {
  PINT_QUART_ABBREVIATION_STANDARD_UNITS,
  normalizeOperationalQuantity
} from "../services/domain/operationalMapping";
import { normalizeInventoryItem } from "../services/miseValidation";
import type { InventoryItem } from "../types/mise";

const migration = readFileSync(
  new URL(
    "../supabase/migrations/20261203040000_pint_quart_abbreviation_standard_units.sql",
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

const PINT_ABBREVIATIONS = ["pt", "pts"] as const;
const QUART_ABBREVIATIONS = ["qt", "qts"] as const;
const ALL_ABBREVIATIONS = [...PINT_ABBREVIATIONS, ...QUART_ABBREVIATIONS] as const;
const PINT_ML = 473.176473;
const QUART_ML = 946.352946;

function item(overrides: Partial<InventoryItem> = {}): InventoryItem {
  return {
    id: "item-1",
    restaurant_id: "restaurant-a",
    item_name: "House cream",
    category: "Dairy",
    unit: "pt",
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

test("SQL and TypeScript admit the same pint/quart abbreviations", () => {
  for (const unit of PINT_ABBREVIATIONS) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'ml'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 473\\.176473\\b`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(`${unit}:\\s*\\{\\s*multiplier:\\s*473\\.176473,\\s*unit:\\s*"ml"`),
      `TypeScript DIRECT_UNITS missing for ${unit}`
    );
  }

  for (const unit of QUART_ABBREVIATIONS) {
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 'ml'`),
      `SQL canonical unit missing for ${unit}`
    );
    assert.match(
      migration,
      new RegExp(`when '${unit}' then 946\\.352946\\b`),
      `SQL quantity missing for ${unit}`
    );
    assert.match(
      operationalMapping,
      new RegExp(`${unit}:\\s*\\{\\s*multiplier:\\s*946\\.352946,\\s*unit:\\s*"ml"`),
      `TypeScript DIRECT_UNITS missing for ${unit}`
    );
  }

  assert.deepEqual(
    [...PINT_QUART_ABBREVIATION_STANDARD_UNITS].sort(),
    [...ALL_ABBREVIATIONS].sort()
  );

  // Labeled evidence: MISE-004C purchase-line volume vocabulary already names
  // these abbreviations beside the full pint/quart words.
  for (const token of ALL_ABBREVIATIONS) {
    assert.match(
      purchaseLineLedger,
      new RegExp(`\\('${token}','volume'\\)`),
      `MISE-004C purchase-line vocabulary missing labeled volume token ${token}`
    );
  }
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

test("TypeScript normalizes pint/quart abbreviations onto the ml standards", () => {
  for (const unit of PINT_ABBREVIATIONS) {
    assert.deepEqual(
      normalizeOperationalQuantity({ quantity: 1, unit }),
      {
        ok: true,
        quantity: PINT_ML,
        unit: "ml",
        blockers: []
      },
      `${unit} should normalize to ${PINT_ML} ml`
    );
    assert.equal(canonicalInventoryUnit(unit), "pint");
  }

  for (const unit of QUART_ABBREVIATIONS) {
    assert.deepEqual(
      normalizeOperationalQuantity({ quantity: 1, unit }),
      {
        ok: true,
        quantity: QUART_ML,
        unit: "ml",
        blockers: []
      },
      `${unit} should normalize to ${QUART_ML} ml`
    );
    assert.equal(canonicalInventoryUnit(unit), "quart");
  }

  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "pt" }), {
    ok: true,
    quantity: PINT_ML * 2,
    unit: "ml",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 2, unit: "pt." }), {
    ok: true,
    quantity: PINT_ML * 2,
    unit: "ml",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 3, unit: "qts" }), {
    ok: true,
    quantity: QUART_ML * 3,
    unit: "ml",
    blockers: []
  });
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 3, unit: "qt." }), {
    ok: true,
    quantity: QUART_ML * 3,
    unit: "ml",
    blockers: []
  });

  assert.equal(inventoryUnitsAreCompatible("pt", "pint"), true);
  assert.equal(inventoryUnitsAreCompatible("pts", "pint"), true);
  assert.equal(inventoryUnitsAreCompatible("pt.", "pint"), true);
  assert.equal(inventoryUnitsAreCompatible("qt", "quart"), true);
  assert.equal(inventoryUnitsAreCompatible("qts", "quart"), true);
  assert.equal(inventoryUnitsAreCompatible("qt.", "quart"), true);
  assert.equal(inventoryUnitsAreCompatible("pt", "qt"), false);
  assert.equal(inventoryUnitsAreCompatible("pt", "ml"), false);
  assert.equal(inventoryUnitsAreCompatible("qt", "gallon"), false);
  assert.equal(canonicalInventoryUnit("case"), "case");
  assert.match(inventoryUnits, /pt:\s*"pint"/);
  assert.match(inventoryUnits, /pts:\s*"pint"/);
  assert.match(inventoryUnits, /qt:\s*"quart"/);
  assert.match(inventoryUnits, /qts:\s*"quart"/);
});

test("client inventory shape verifies pint/quart abbreviation units", () => {
  const pint = normalizeInventoryItem(item({ unit: "pt" }));
  assert.equal(pint.canonical_unit, "ml");
  assert.equal(pint.canonical_quantity_per_unit, PINT_ML);
  assert.equal(pint.canonical_unit_verification_status, "verified");

  const pints = normalizeInventoryItem(item({ unit: "pts", item_name: "Half-and-half" }));
  assert.equal(pints.canonical_unit, "ml");
  assert.equal(pints.canonical_quantity_per_unit, PINT_ML);
  assert.equal(pints.canonical_unit_verification_status, "verified");

  const dottedPint = normalizeInventoryItem(item({ unit: "pt.", item_name: "Stock" }));
  assert.equal(dottedPint.canonical_unit, "ml");
  assert.equal(dottedPint.canonical_quantity_per_unit, PINT_ML);
  assert.equal(dottedPint.canonical_unit_verification_status, "verified");

  const quart = normalizeInventoryItem(item({ unit: "qt", item_name: "Fryer oil" }));
  assert.equal(quart.canonical_unit, "ml");
  assert.equal(quart.canonical_quantity_per_unit, QUART_ML);
  assert.equal(quart.canonical_unit_verification_status, "verified");

  const quarts = normalizeInventoryItem(item({ unit: "qts", item_name: "Simple syrup" }));
  assert.equal(quarts.canonical_unit, "ml");
  assert.equal(quarts.canonical_quantity_per_unit, QUART_ML);
  assert.equal(quarts.canonical_unit_verification_status, "verified");

  const dottedQuart = normalizeInventoryItem(item({ unit: "qt.", item_name: "Milk" }));
  assert.equal(dottedQuart.canonical_unit, "ml");
  assert.equal(dottedQuart.canonical_quantity_per_unit, QUART_ML);
  assert.equal(dottedQuart.canonical_unit_verification_status, "verified");

  const pack = normalizeInventoryItem(item({ unit: "case" }));
  assert.equal(pack.canonical_unit, null);
  assert.equal(pack.canonical_unit_verification_status, "draft");
});
