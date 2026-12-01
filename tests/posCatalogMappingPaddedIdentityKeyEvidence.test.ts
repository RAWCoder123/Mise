import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertPosCatalogExternalCatalogItemId,
  assertPosCatalogExternalVariationId,
  validatePosCatalogExternalCatalogItemIdEvidence,
  validatePosCatalogExternalVariationIdEvidence
} from "../services/domain/posCatalogMappingIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201030000_pos_catalog_mapping_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/pos_catalog_mapping_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/posCatalogMappingIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleCatalogItemId = "IXXXXPADDEDITEM01";
const sampleVariationId = "VXXXXPADDEDVAR01";

test("validatePosCatalogExternalCatalogItemIdEvidence rejects padded keys", () => {
  assert.equal(
    validatePosCatalogExternalCatalogItemIdEvidence({
      externalCatalogItemId: sampleCatalogItemId
    }),
    null
  );
  assert.equal(
    validatePosCatalogExternalCatalogItemIdEvidence({
      externalCatalogItemId: `  ${sampleCatalogItemId}  `
    }),
    "invalid_external_catalog_item_id_shape"
  );
  assert.equal(
    validatePosCatalogExternalCatalogItemIdEvidence({
      externalCatalogItemId: `\t${sampleCatalogItemId}\n`
    }),
    "invalid_external_catalog_item_id_shape"
  );
});

test("validatePosCatalogExternalVariationIdEvidence rejects padded keys", () => {
  assert.equal(
    validatePosCatalogExternalVariationIdEvidence({
      externalVariationId: sampleVariationId
    }),
    null
  );
  assert.equal(
    validatePosCatalogExternalVariationIdEvidence({
      externalVariationId: ""
    }),
    null
  );
  assert.equal(
    validatePosCatalogExternalVariationIdEvidence({
      externalVariationId: `  ${sampleVariationId}  `
    }),
    "invalid_external_variation_id_shape"
  );
  assert.equal(
    validatePosCatalogExternalVariationIdEvidence({
      externalVariationId: "   "
    }),
    "invalid_external_variation_id_shape"
  );
});

test("assertPosCatalogExternalCatalogItemId rejects padded keys", () => {
  assert.throws(
    () =>
      assertPosCatalogExternalCatalogItemId(`  ${sampleCatalogItemId}  `),
    /external catalog item id must be non-blank and unpadded/i
  );
});

test("assertPosCatalogExternalCatalogItemId rejects tab/newline-padded keys", () => {
  assert.throws(
    () =>
      assertPosCatalogExternalCatalogItemId(`\t${sampleCatalogItemId}\n`),
    /external catalog item id must be non-blank and unpadded/i
  );
});

test("assertPosCatalogExternalCatalogItemId accepts trimmed keys", () => {
  assert.equal(
    assertPosCatalogExternalCatalogItemId(sampleCatalogItemId),
    sampleCatalogItemId
  );
});

test("assertPosCatalogExternalCatalogItemId still rejects blank/whitespace keys", () => {
  assert.throws(
    () => assertPosCatalogExternalCatalogItemId("   "),
    /require an external catalog item id/i
  );
});

test("assertPosCatalogExternalVariationId rejects padded keys and accepts empty", () => {
  assert.equal(assertPosCatalogExternalVariationId(""), "");
  assert.equal(
    assertPosCatalogExternalVariationId(sampleVariationId),
    sampleVariationId
  );
  assert.throws(
    () => assertPosCatalogExternalVariationId(`  ${sampleVariationId}  `),
    /external variation id must be unpadded/i
  );
  assert.throws(
    () => assertPosCatalogExternalVariationId("   "),
    /external variation id must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_pos_catalog_mapping_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.pos_catalog_item_mappings[\s\S]*enforce_pos_catalog_mapping_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /POS catalog mapping external catalog item id must be non-blank and unpadded/
  );
  assert.match(
    migration,
    /POS catalog mapping external variation id must be unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function private\.complete_square_oauth/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.sync_square/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_pos_catalog_mapping_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validatePosCatalogExternalCatalogItemIdEvidence/);
  assert.match(domain, /validatePosCatalogExternalVariationIdEvidence/);
  assert.match(evidence, /invalid_external_catalog_item_id_shape/);
  assert.match(evidence, /invalid_external_variation_id_shape/);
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
  assert.equal(planned, 12);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(
    pgTap,
    /POS catalog mapping external catalog item id must be non-blank and unpadded/
  );
  assert.match(
    pgTap,
    /POS catalog mapping external variation id must be unpadded/
  );
  assert.match(pgTap, /padded external_catalog_item_id/);
  assert.match(pgTap, /padded external_variation_id/);
  assert.match(pgTap, /tab\/newline-padded external_catalog_item_id/);
  assert.match(pgTap, /tab\/newline-padded external_variation_id/);
  assert.match(pgTap, /trimmed identity keys/);
  assert.match(pgTap, /padded twin of an existing trimmed key/);
  assert.match(pgTap, /empty external_variation_id/);
  assert.match(pgTap, /whitespace-only external_variation_id/);
});
