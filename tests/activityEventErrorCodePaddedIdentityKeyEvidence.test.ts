import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertActivityEventErrorCode,
  validateActivityEventErrorCodeEvidence
} from "../services/domain/activityEventErrorCodeIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261202000000_activity_event_error_code_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/activity_event_error_code_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/activityEventErrorCodeIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleErrorCode = "supplier_email_outcome_unknown";

test("validateActivityEventErrorCodeEvidence rejects padded keys", () => {
  assert.equal(
    validateActivityEventErrorCodeEvidence({
      errorCode: sampleErrorCode
    }),
    null
  );
  assert.equal(
    validateActivityEventErrorCodeEvidence({
      errorCode: null
    }),
    null
  );
  assert.equal(
    validateActivityEventErrorCodeEvidence({
      errorCode: `  ${sampleErrorCode}  `
    }),
    "invalid_error_code_shape"
  );
  assert.equal(
    validateActivityEventErrorCodeEvidence({
      errorCode: `\t${sampleErrorCode}\n`
    }),
    "invalid_error_code_shape"
  );
  assert.equal(
    validateActivityEventErrorCodeEvidence({
      errorCode: "   "
    }),
    "invalid_error_code_shape"
  );
});

test("assertActivityEventErrorCode rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertActivityEventErrorCode(null), null);
  assert.equal(
    assertActivityEventErrorCode(sampleErrorCode),
    sampleErrorCode
  );
  assert.throws(
    () => assertActivityEventErrorCode(`  ${sampleErrorCode}  `),
    /error code must be unpadded/i
  );
  assert.throws(
    () => assertActivityEventErrorCode(`\t${sampleErrorCode}\n`),
    /error code must be unpadded/i
  );
  assert.throws(
    () => assertActivityEventErrorCode("   "),
    /error code must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_activity_event_error_code_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.activity_events[\s\S]*enforce_activity_event_error_code_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Activity event error code must be unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function private\.append_activity_event/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.service_append_activity_event/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_activity_event_error_code_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateActivityEventErrorCodeEvidence/);
  assert.match(evidence, /invalid_error_code_shape/);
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
  assert.match(pgTap, /Activity event error code must be unpadded/);
  assert.match(pgTap, /padded error_code/);
  assert.match(pgTap, /tab\/newline-padded error_code/);
  assert.match(pgTap, /trimmed error_code/);
  assert.match(pgTap, /null error_code/);
  assert.match(
    pgTap,
    /padded twin of an existing trimmed error_code/
  );
  assert.match(pgTap, /whitespace-only error_code/);
  assert.match(pgTap, /RPC padded error_code still trims/);
  assert.match(
    pgTap,
    /RPC padded error_code stores the trimmed identity/
  );
});
