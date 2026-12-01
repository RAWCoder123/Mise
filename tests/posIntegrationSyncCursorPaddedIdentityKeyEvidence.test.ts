import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertPosIntegrationSyncCursor,
  validatePosIntegrationSyncCursorEvidence
} from "../services/domain/posIntegrationSyncCursorIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201160000_pos_integration_sync_cursor_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/pos_integration_sync_cursor_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/posIntegrationSyncCursorIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleSyncCursor = "cursor-square-1";

test("validatePosIntegrationSyncCursorEvidence rejects padded keys", () => {
  assert.equal(
    validatePosIntegrationSyncCursorEvidence({
      syncCursor: sampleSyncCursor
    }),
    null
  );
  assert.equal(
    validatePosIntegrationSyncCursorEvidence({
      syncCursor: null
    }),
    null
  );
  assert.equal(
    validatePosIntegrationSyncCursorEvidence({
      syncCursor: `  ${sampleSyncCursor}  `
    }),
    "invalid_sync_cursor_shape"
  );
  assert.equal(
    validatePosIntegrationSyncCursorEvidence({
      syncCursor: `\t${sampleSyncCursor}\n`
    }),
    "invalid_sync_cursor_shape"
  );
  assert.equal(
    validatePosIntegrationSyncCursorEvidence({
      syncCursor: "   "
    }),
    "invalid_sync_cursor_shape"
  );
});

test("assertPosIntegrationSyncCursor rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertPosIntegrationSyncCursor(null), null);
  assert.equal(
    assertPosIntegrationSyncCursor(sampleSyncCursor),
    sampleSyncCursor
  );
  assert.throws(
    () => assertPosIntegrationSyncCursor(`  ${sampleSyncCursor}  `),
    /sync cursor must be unpadded/i
  );
  assert.throws(
    () => assertPosIntegrationSyncCursor(`\t${sampleSyncCursor}\n`),
    /sync cursor must be unpadded/i
  );
  assert.throws(
    () => assertPosIntegrationSyncCursor("   "),
    /sync cursor must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_pos_integration_sync_cursor_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on public\.pos_integrations[\s\S]*enforce_pos_integration_sync_cursor_padded_identity_key_evidence/
  );
  assert.match(migration, /POS integration sync cursor must be unpadded/);
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_apply_square_sync_result/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_complete_square_oauth/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_pos_integration_sync_cursor_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validatePosIntegrationSyncCursorEvidence/);
  assert.match(evidence, /invalid_sync_cursor_shape/);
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
  assert.match(pgTap, /POS integration sync cursor must be unpadded/);
  assert.match(pgTap, /padded sync_cursor/);
  assert.match(pgTap, /tab\/newline-padded sync_cursor/);
  assert.match(pgTap, /trimmed sync_cursor/);
  assert.match(pgTap, /null sync_cursor/);
  assert.match(pgTap, /padded twin of an existing trimmed sync_cursor/);
  assert.match(pgTap, /whitespace-only sync_cursor/);
  assert.match(pgTap, /direct update rejects padded sync_cursor/);
  assert.match(pgTap, /direct update accepts trimmed sync_cursor/);
});
