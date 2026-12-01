import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertPosSaleProviderCatalogItemId,
  assertPosSaleProviderLocationId,
  assertPosSaleProviderVariationId,
  validatePosSaleProviderCatalogItemIdEvidence,
  validatePosSaleProviderLocationIdEvidence,
  validatePosSaleProviderVariationIdEvidence
} from "../services/domain/posSaleIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201050000_pos_sale_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/pos_sale_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/posSaleIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleLocationId = "LXXXXPADDEDLOC01";
const sampleCatalogItemId = "IXXXXPADDEDITEM01";
const sampleVariationId = "VXXXXPADDEDVAR01";

test("validatePosSaleProviderLocationIdEvidence rejects padded keys", () => {
  assert.equal(
    validatePosSaleProviderLocationIdEvidence({
      providerLocationId: sampleLocationId
    }),
    null
  );
  assert.equal(
    validatePosSaleProviderLocationIdEvidence({
      providerLocationId: null
    }),
    null
  );
  assert.equal(
    validatePosSaleProviderLocationIdEvidence({
      providerLocationId: `  ${sampleLocationId}  `
    }),
    "invalid_provider_location_id_shape"
  );
  assert.equal(
    validatePosSaleProviderLocationIdEvidence({
      providerLocationId: `\t${sampleLocationId}\n`
    }),
    "invalid_provider_location_id_shape"
  );
  assert.equal(
    validatePosSaleProviderLocationIdEvidence({
      providerLocationId: "   "
    }),
    "invalid_provider_location_id_shape"
  );
});

test("validatePosSaleProviderCatalogItemIdEvidence rejects padded keys", () => {
  assert.equal(
    validatePosSaleProviderCatalogItemIdEvidence({
      providerCatalogItemId: sampleCatalogItemId
    }),
    null
  );
  assert.equal(
    validatePosSaleProviderCatalogItemIdEvidence({
      providerCatalogItemId: null
    }),
    null
  );
  assert.equal(
    validatePosSaleProviderCatalogItemIdEvidence({
      providerCatalogItemId: `  ${sampleCatalogItemId}  `
    }),
    "invalid_provider_catalog_item_id_shape"
  );
  assert.equal(
    validatePosSaleProviderCatalogItemIdEvidence({
      providerCatalogItemId: "   "
    }),
    "invalid_provider_catalog_item_id_shape"
  );
});

test("validatePosSaleProviderVariationIdEvidence rejects padded keys", () => {
  assert.equal(
    validatePosSaleProviderVariationIdEvidence({
      providerVariationId: sampleVariationId
    }),
    null
  );
  assert.equal(
    validatePosSaleProviderVariationIdEvidence({
      providerVariationId: null
    }),
    null
  );
  assert.equal(
    validatePosSaleProviderVariationIdEvidence({
      providerVariationId: `  ${sampleVariationId}  `
    }),
    "invalid_provider_variation_id_shape"
  );
  assert.equal(
    validatePosSaleProviderVariationIdEvidence({
      providerVariationId: "   "
    }),
    "invalid_provider_variation_id_shape"
  );
});

test("assertPosSaleProviderLocationId rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertPosSaleProviderLocationId(null), null);
  assert.equal(
    assertPosSaleProviderLocationId(sampleLocationId),
    sampleLocationId
  );
  assert.throws(
    () => assertPosSaleProviderLocationId(`  ${sampleLocationId}  `),
    /provider location id must be unpadded/i
  );
  assert.throws(
    () => assertPosSaleProviderLocationId(`\t${sampleLocationId}\n`),
    /provider location id must be unpadded/i
  );
});

test("assertPosSaleProviderCatalogItemId rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertPosSaleProviderCatalogItemId(null), null);
  assert.equal(
    assertPosSaleProviderCatalogItemId(sampleCatalogItemId),
    sampleCatalogItemId
  );
  assert.throws(
    () => assertPosSaleProviderCatalogItemId(`  ${sampleCatalogItemId}  `),
    /provider catalog item id must be unpadded/i
  );
});

test("assertPosSaleProviderVariationId rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertPosSaleProviderVariationId(null), null);
  assert.equal(
    assertPosSaleProviderVariationId(sampleVariationId),
    sampleVariationId
  );
  assert.throws(
    () => assertPosSaleProviderVariationId(`  ${sampleVariationId}  `),
    /provider variation id must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_pos_sale_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.pos_sales[\s\S]*enforce_pos_sale_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /POS sale provider location id must be unpadded/
  );
  assert.match(
    migration,
    /POS sale provider catalog item id must be unpadded/
  );
  assert.match(
    migration,
    /POS sale provider variation id must be unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function private\.complete_square_oauth/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.service_apply_square_sync_result/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_pos_sale_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validatePosSaleProviderLocationIdEvidence/);
  assert.match(domain, /validatePosSaleProviderCatalogItemIdEvidence/);
  assert.match(domain, /validatePosSaleProviderVariationIdEvidence/);
  assert.match(evidence, /invalid_provider_location_id_shape/);
  assert.match(evidence, /invalid_provider_catalog_item_id_shape/);
  assert.match(evidence, /invalid_provider_variation_id_shape/);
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
  assert.match(pgTap, /POS sale provider location id must be unpadded/);
  assert.match(pgTap, /POS sale provider catalog item id must be unpadded/);
  assert.match(pgTap, /POS sale provider variation id must be unpadded/);
  assert.match(pgTap, /padded provider_location_id/);
  assert.match(pgTap, /padded provider_catalog_item_id/);
  assert.match(pgTap, /padded provider_variation_id/);
  assert.match(pgTap, /trimmed provider identity keys/);
  assert.match(pgTap, /padded twin of an existing trimmed provider location/);
  assert.match(pgTap, /null provider identity keys/);
  assert.match(pgTap, /whitespace-only provider_location_id/);
  assert.match(pgTap, /whitespace-only provider_catalog_item_id/);
  assert.match(pgTap, /whitespace-only provider_variation_id/);
});
