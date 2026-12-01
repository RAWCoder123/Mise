import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertPosLocationExternalLocationId,
  validatePosLocationExternalLocationIdEvidence
} from "../services/domain/posLocationIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201020000_pos_location_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/pos_location_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/posLocationIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleExternalLocationId = "LXXXXPADDEDLOCATION01";

test("validatePosLocationExternalLocationIdEvidence rejects padded keys", () => {
  assert.equal(
    validatePosLocationExternalLocationIdEvidence({
      externalLocationId: sampleExternalLocationId
    }),
    null
  );
  assert.equal(
    validatePosLocationExternalLocationIdEvidence({
      externalLocationId: `  ${sampleExternalLocationId}  `
    }),
    "invalid_external_location_id_shape"
  );
  assert.equal(
    validatePosLocationExternalLocationIdEvidence({
      externalLocationId: `\t${sampleExternalLocationId}\n`
    }),
    "invalid_external_location_id_shape"
  );
});

test("assertPosLocationExternalLocationId rejects padded keys", () => {
  assert.throws(
    () => assertPosLocationExternalLocationId(`  ${sampleExternalLocationId}  `),
    /external location id must be non-blank and unpadded/i
  );
});

test("assertPosLocationExternalLocationId rejects tab/newline-padded keys", () => {
  assert.throws(
    () =>
      assertPosLocationExternalLocationId(`\t${sampleExternalLocationId}\n`),
    /external location id must be non-blank and unpadded/i
  );
});

test("assertPosLocationExternalLocationId accepts trimmed keys", () => {
  assert.equal(
    assertPosLocationExternalLocationId(sampleExternalLocationId),
    sampleExternalLocationId
  );
});

test("assertPosLocationExternalLocationId still rejects blank/whitespace keys", () => {
  assert.throws(
    () => assertPosLocationExternalLocationId("   "),
    /require an external location id/i
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_pos_location_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.pos_locations[\s\S]*enforce_pos_location_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /POS location external location id must be non-blank and unpadded/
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
    /revoke all on function private\.enforce_pos_location_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validatePosLocationExternalLocationIdEvidence/);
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
  assert.equal(planned, 8);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(
    pgTap,
    /POS location external location id must be non-blank and unpadded/
  );
  assert.match(pgTap, /padded external_location_id/);
  assert.match(pgTap, /tab\/newline-padded external_location_id/);
  assert.match(pgTap, /trimmed identity keys/);
  assert.match(pgTap, /padded twin of an existing trimmed key/);
});
