import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertPosIntegrationExternalLocationId,
  validatePosIntegrationExternalLocationIdEvidence
} from "../services/domain/posIntegrationExternalLocationIdIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201170000_pos_integration_external_location_id_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/pos_integration_external_location_id_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/posIntegrationExternalLocationIdIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleExternalLocationId = "loc-square-1";

test("validatePosIntegrationExternalLocationIdEvidence rejects padded keys", () => {
  assert.equal(
    validatePosIntegrationExternalLocationIdEvidence({
      externalLocationId: sampleExternalLocationId
    }),
    null
  );
  assert.equal(
    validatePosIntegrationExternalLocationIdEvidence({
      externalLocationId: null
    }),
    null
  );
  assert.equal(
    validatePosIntegrationExternalLocationIdEvidence({
      externalLocationId: `  ${sampleExternalLocationId}  `
    }),
    "invalid_external_location_id_shape"
  );
  assert.equal(
    validatePosIntegrationExternalLocationIdEvidence({
      externalLocationId: `\t${sampleExternalLocationId}\n`
    }),
    "invalid_external_location_id_shape"
  );
  assert.equal(
    validatePosIntegrationExternalLocationIdEvidence({
      externalLocationId: "   "
    }),
    "invalid_external_location_id_shape"
  );
});

test("assertPosIntegrationExternalLocationId rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertPosIntegrationExternalLocationId(null), null);
  assert.equal(
    assertPosIntegrationExternalLocationId(sampleExternalLocationId),
    sampleExternalLocationId
  );
  assert.throws(
    () =>
      assertPosIntegrationExternalLocationId(
        `  ${sampleExternalLocationId}  `
      ),
    /external location id must be unpadded/i
  );
  assert.throws(
    () =>
      assertPosIntegrationExternalLocationId(
        `\t${sampleExternalLocationId}\n`
      ),
    /external location id must be unpadded/i
  );
  assert.throws(
    () => assertPosIntegrationExternalLocationId("   "),
    /external location id must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_pos_integration_external_location_id_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on public\.pos_integrations[\s\S]*enforce_pos_integration_external_location_id_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /POS integration external location id must be unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_complete_square_oauth/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_apply_square_sync_result/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_pos_integration_external_location_id_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validatePosIntegrationExternalLocationIdEvidence/);
  assert.match(evidence, /invalid_external_location_id_shape/);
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
  assert.match(pgTap, /POS integration external location id must be unpadded/);
  assert.match(pgTap, /padded external_location_id/);
  assert.match(pgTap, /tab\/newline-padded external_location_id/);
  assert.match(pgTap, /trimmed external_location_id/);
  assert.match(pgTap, /null external_location_id/);
  assert.match(
    pgTap,
    /padded twin of an existing trimmed external_location_id/
  );
  assert.match(pgTap, /whitespace-only external_location_id/);
  assert.match(pgTap, /direct update rejects padded external_location_id/);
  assert.match(pgTap, /direct update accepts trimmed external_location_id/);
});
