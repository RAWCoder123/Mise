import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiLowerCLocale,
  canonicalQuantityPerStandardUnit,
  canonicalUnitForStandardUnit,
  normalizeCanonicalStandardUnitKey
} from "../services/domain/canonicalStandardUnits";
import { normalizeOperationalQuantity } from "../services/domain/operationalMapping";

const migration = readFileSync(
  new URL(
    "../supabase/migrations/20261203211000_mise_005d_canonical_unit_locale_pin.sql",
    import.meta.url
  ),
  "utf8"
);

test("ASCII C-locale lower never folds dotted/dotless I the way Turkish locales do", () => {
  assert.equal(asciiLowerCLocale("KILOGRAM"), "kilogram");
  assert.equal(asciiLowerCLocale("FL OZ"), "fl oz");
  // U+0130 Latin capital I with dot above must stay distinct from ASCII I.
  assert.equal(asciiLowerCLocale("\u0130"), "\u0130");
  // Pre-lowercased Turkish dotless i is left alone (not in A-Z).
  assert.equal(asciiLowerCLocale("k\u0131logram"), "k\u0131logram");
});

test("canonical unit helpers match the main vocabulary under mixed case and trim", () => {
  assert.equal(canonicalUnitForStandardUnit("  KG  "), "g");
  assert.equal(canonicalUnitForStandardUnit("Kilograms"), "g");
  assert.equal(canonicalUnitForStandardUnit("FL OZ"), "ml");
  assert.equal(canonicalUnitForStandardUnit("Fluid Ounce"), "ml");
  assert.equal(canonicalUnitForStandardUnit("EA"), "each");
  assert.equal(canonicalUnitForStandardUnit("case"), null);
  assert.equal(canonicalUnitForStandardUnit(""), null);
  assert.equal(canonicalUnitForStandardUnit(null), null);
});

test("canonical quantity helpers stay aligned with the SQL factors", () => {
  assert.equal(canonicalQuantityPerStandardUnit("kg"), 1000);
  assert.equal(canonicalQuantityPerStandardUnit("LB"), 453.59237);
  assert.equal(canonicalQuantityPerStandardUnit("tbsp"), 14.78676478125);
  assert.equal(canonicalQuantityPerStandardUnit("each"), 1);
  assert.equal(canonicalQuantityPerStandardUnit("pack"), null);
});

test("Turkish-shaped keys that would break locale-aware lower stay unknown", () => {
  // Under tr_TR, lower('I') → ı. That must not silently match kilogram here.
  assert.equal(normalizeCanonicalStandardUnitKey("K\u0130LOGRAM"), "k\u0130logram");
  assert.equal(canonicalUnitForStandardUnit("K\u0130LOGRAM"), null);
  assert.equal(canonicalQuantityPerStandardUnit("K\u0130LOGRAM"), null);
});

test("operational mapping quantity normalize uses the C-locale lower pin", () => {
  assert.deepEqual(normalizeOperationalQuantity({ quantity: 1, unit: "KG" }), {
    ok: true,
    quantity: 1000,
    unit: "g",
    blockers: []
  });
  assert.equal(normalizeOperationalQuantity({ quantity: 2, unit: "TBSP" }).unit, "ml");
  // Dotless-i kilogram must not resolve as a verified standard.
  assert.deepEqual(
    normalizeOperationalQuantity({ quantity: 1, unit: "k\u0131logram" }).blockers,
    ["unknown_unit"]
  );
});

test("the MISE-005D migration pins both helpers to COLLATE C without changing vocabulary", () => {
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
    /pg_catalog\.lower\(pg_catalog\.btrim\(coalesce\(p_unit, ''\)\) collate "C"\) collate "C"/
  );
  assert.match(migration, /when 'fl oz' then 'ml'/);
  assert.match(migration, /when 'fl oz' then 29\.5735295625/);
  assert.match(migration, /MISE-005D/);
  assert.equal(
    (migration.match(/collate "C"/g) ?? []).length >= 4,
    true,
    "both helpers pin lower and the CASE key to COLLATE C"
  );
});
