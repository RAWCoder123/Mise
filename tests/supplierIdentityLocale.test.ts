import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  normalizeDemoSupplierDisplayName,
  demoSupplierNormalizedName
} from "../services/demo/demoSupplierIdentity";
import {
  normalizeSupplierDisplayName,
  normalizeSupplierName
} from "../services/domain/supplierIdentity";
import { foldPurchaseLineAccents } from "../services/domain/purchaseLines";

const migration = readFileSync(
  new URL(
    "../supabase/migrations/20261207210000_mise_005b_supplier_name_locale_pin.sql",
    import.meta.url
  ),
  "utf8"
);

test("display normalize preserves accents and collapses only C-locale whitespace", () => {
  assert.equal(normalizeSupplierDisplayName("  Café   Roma  "), "Café Roma");
  assert.equal(
    normalizeSupplierDisplayName("Fresh\u00a0Poultry\u00a0Supply"),
    "Fresh Poultry Supply"
  );
  assert.equal(normalizeSupplierDisplayName("\t\n"), null);
});

test("discovery keys fold accents and ignore locale case differences", () => {
  assert.equal(normalizeSupplierName("Café Roma"), "cafe roma");
  assert.equal(normalizeSupplierName("CAFÉ ROMA"), "cafe roma");
  assert.equal(normalizeSupplierName("Cafe Roma"), "cafe roma");
  assert.equal(normalizeSupplierName("JALAPEÑO Farms"), "jalapeno farms");
  assert.equal(normalizeSupplierName("Weißbier Haus"), "weissbier haus");
});

test("demo helpers stay on the same locale-pinned contract", () => {
  assert.equal(normalizeDemoSupplierDisplayName("  Café\u00a0Roma  "), "Café Roma");
  assert.equal(demoSupplierNormalizedName("CAFÉ ROMA"), "cafe roma");
  assert.equal(demoSupplierNormalizedName("Cafe Roma"), demoSupplierNormalizedName("Café Roma"));
  assert.throws(() => normalizeDemoSupplierDisplayName("bad\u0001name"), /valid supplier name/i);
});

test("TypeScript discovery keys reuse the purchase-line Latin accent fold", () => {
  assert.equal(foldPurchaseLineAccents("É"), "E");
  assert.equal(normalizeSupplierName("École Distributing"), "ecole distributing");
});

test("the MISE-005B migration pins both helpers and restores the CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.normalize_supplier_display_name\(p_name text\)/
  );
  assert.match(
    migration,
    /create or replace function private\.normalize_supplier_name\(p_name text\)/
  );
  assert.match(migration, /collate "C"/);
  assert.match(migration, /private\.fold_purchase_line_accents/);
  assert.match(migration, /replace\(p_name, U&'\\00A0', ' '\)/);
  assert.match(
    migration,
    /add constraint suppliers_display_name_check[\s\S]*display_name collate "C"\) !~ '\[\[:cntrl:\]\]'/
  );
  assert.match(
    migration,
    /MISE-005B refused to pin supplier names: % normalized-key collision/
  );
  assert.match(
    migration,
    /\(coalesce\(p_display_name, ''\) collate "C"\) ~ '\[\[:cntrl:\]\]'/
  );
});
