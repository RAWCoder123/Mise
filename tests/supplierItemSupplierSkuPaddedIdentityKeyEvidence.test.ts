import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertSupplierItemSupplierSku,
  validateSupplierItemSupplierSkuEvidence
} from "../services/domain/supplierItemSupplierSkuIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261202100000_supplier_item_supplier_sku_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/supplier_item_supplier_sku_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/supplierItemSupplierSkuIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleSupplierSku = "SKU-CHICKEN-40LB";

test("validateSupplierItemSupplierSkuEvidence rejects padded keys", () => {
  assert.equal(
    validateSupplierItemSupplierSkuEvidence({
      supplierSku: sampleSupplierSku
    }),
    null
  );
  assert.equal(
    validateSupplierItemSupplierSkuEvidence({
      supplierSku: null
    }),
    null
  );
  assert.equal(
    validateSupplierItemSupplierSkuEvidence({
      supplierSku: `  ${sampleSupplierSku}  `
    }),
    "invalid_identity_key_shape"
  );
  assert.equal(
    validateSupplierItemSupplierSkuEvidence({
      supplierSku: `\t${sampleSupplierSku}\n`
    }),
    "invalid_identity_key_shape"
  );
  assert.equal(
    validateSupplierItemSupplierSkuEvidence({
      supplierSku: "   "
    }),
    "invalid_identity_key_shape"
  );
});

test("assertSupplierItemSupplierSku rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertSupplierItemSupplierSku(null), null);
  assert.equal(
    assertSupplierItemSupplierSku(sampleSupplierSku),
    sampleSupplierSku
  );
  assert.throws(
    () => assertSupplierItemSupplierSku(`  ${sampleSupplierSku}  `),
    /supplier SKU must be unpadded/i
  );
  assert.throws(
    () => assertSupplierItemSupplierSku(`\t${sampleSupplierSku}\n`),
    /supplier SKU must be unpadded/i
  );
  assert.throws(
    () => assertSupplierItemSupplierSku("   "),
    /supplier SKU must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_supplier_item_supplier_sku_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on public\.supplier_items[\s\S]*enforce_supplier_item_supplier_sku_padded_identity_key_evidence/
  );
  assert.match(migration, /Supplier item supplier SKU must be unpadded/);
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function public\.capture_inventory_item_supplier_sku/i
  );
  assert.doesNotMatch(migration, /supplier_name <> btrim/i);
  assert.doesNotMatch(migration, /item_name <> btrim/i);
  assert.match(
    migration,
    /revoke all on function private\.enforce_supplier_item_supplier_sku_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateSupplierItemSupplierSkuEvidence/);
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
  assert.equal(planned, 11);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /Supplier item supplier SKU must be unpadded/);
  assert.match(pgTap, /padded supplier_sku/);
  assert.match(pgTap, /tab\/newline-padded supplier_sku/);
  assert.match(pgTap, /trimmed supplier_sku/);
  assert.match(pgTap, /null supplier_sku/);
  assert.match(pgTap, /padded twin of an existing trimmed supplier_sku/);
  assert.match(pgTap, /whitespace-only supplier_sku/);
  assert.match(pgTap, /direct update rejects padded supplier_sku/);
  assert.match(pgTap, /direct update accepts trimmed supplier_sku/);
});
