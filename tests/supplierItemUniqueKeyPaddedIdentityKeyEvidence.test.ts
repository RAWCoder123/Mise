import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertSupplierItemItemName,
  assertSupplierItemSupplierName,
  assertSupplierItemUnit,
  validateSupplierItemItemNameEvidence,
  validateSupplierItemSupplierNameEvidence,
  validateSupplierItemUnitEvidence
} from "../services/domain/supplierItemUniqueKeyIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261202110000_supplier_item_unique_key_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/supplier_item_unique_key_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/supplierItemUniqueKeyIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleSupplierName = "Metro Produce";
const sampleItemName = "Chicken Breast";
const sampleUnit = "lb";

test("validateSupplierItemUniqueKeyEvidence rejects padded keys", () => {
  assert.equal(
    validateSupplierItemSupplierNameEvidence({
      supplierName: sampleSupplierName
    }),
    null
  );
  assert.equal(
    validateSupplierItemItemNameEvidence({ itemName: sampleItemName }),
    null
  );
  assert.equal(validateSupplierItemUnitEvidence({ unit: sampleUnit }), null);
  assert.equal(
    validateSupplierItemSupplierNameEvidence({
      supplierName: `  ${sampleSupplierName}  `
    }),
    "invalid_identity_key_shape"
  );
  assert.equal(
    validateSupplierItemItemNameEvidence({
      itemName: `\t${sampleItemName}\n`
    }),
    "invalid_identity_key_shape"
  );
  assert.equal(
    validateSupplierItemUnitEvidence({ unit: "   " }),
    "invalid_identity_key_shape"
  );
});

test("assertSupplierItemUniqueKey rejects padded keys and accepts trimmed", () => {
  assert.equal(
    assertSupplierItemSupplierName(sampleSupplierName),
    sampleSupplierName
  );
  assert.equal(assertSupplierItemItemName(sampleItemName), sampleItemName);
  assert.equal(assertSupplierItemUnit(sampleUnit), sampleUnit);
  assert.throws(
    () => assertSupplierItemSupplierName(`  ${sampleSupplierName}  `),
    /supplier name must be unpadded/i
  );
  assert.throws(
    () => assertSupplierItemItemName(`\t${sampleItemName}\n`),
    /item name must be unpadded/i
  );
  assert.throws(
    () => assertSupplierItemUnit("  lb  "),
    /unit must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_supplier_item_unique_key_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on public\.supplier_items[\s\S]*enforce_supplier_item_unique_key_padded_identity_key_evidence/
  );
  assert.match(migration, /Supplier item supplier name must be unpadded/);
  assert.match(migration, /Supplier item item name must be unpadded/);
  assert.match(migration, /Supplier item unit must be unpadded/);
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(migration, /supplier_sku <> btrim/i);
  assert.doesNotMatch(
    migration,
    /create or replace function public\.capture_inventory_item_supplier_sku/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_supplier_item_unique_key_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateSupplierItemSupplierNameEvidence/);
  assert.match(domain, /validateSupplierItemItemNameEvidence/);
  assert.match(domain, /validateSupplierItemUnitEvidence/);
  assert.match(evidence, /invalid_identity_key_shape/);
});

test("pgTAP plan equals assertion call sites and covers forged plus legitimate paths", () => {
  const planMatch = /select plan\((\d+)\);/.exec(pgTap);
  assert.ok(planMatch);
  const planned = Number(planMatch?.[1]);
  const assertionSites = (
    pgTap.match(/^select (?:is|isnt|ok|matches|has_function)\(/gm) ?? []
  ).length;
  assert.equal(
    planned,
    assertionSites,
    "plan must be derived from assertion call sites, never from a passing run"
  );
  assert.equal(planned, 14);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /Supplier item supplier name must be unpadded/);
  assert.match(pgTap, /Supplier item item name must be unpadded/);
  assert.match(pgTap, /Supplier item unit must be unpadded/);
  assert.match(pgTap, /padded supplier_name/);
  assert.match(pgTap, /tab\/newline-padded item_name/);
  assert.match(pgTap, /padded unit/);
  assert.match(pgTap, /trimmed unique-key columns/);
  assert.match(pgTap, /trimmed supplier_name is stored unchanged/);
  assert.match(pgTap, /trimmed item_name is stored unchanged/);
  assert.match(pgTap, /trimmed unit is stored unchanged/);
  assert.match(pgTap, /padded twin of an existing trimmed unique key/);
  assert.match(pgTap, /whitespace-only unit/);
  assert.match(pgTap, /direct update rejects padded supplier_name/);
  assert.match(pgTap, /direct update rejects padded item_name/);
  assert.match(pgTap, /direct update accepts trimmed unit/);
});
