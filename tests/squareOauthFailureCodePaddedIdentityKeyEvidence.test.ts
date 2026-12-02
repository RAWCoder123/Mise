import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertSquareOauthFailureCode,
  validateSquareOauthFailureCodeEvidence
} from "../services/domain/squareOauthFailureCodeIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261202040000_square_oauth_failure_code_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/square_oauth_failure_code_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/squareOauthFailureCodeIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleFailureCode = "provider_denied";

test("validateSquareOauthFailureCodeEvidence rejects padded keys", () => {
  assert.equal(
    validateSquareOauthFailureCodeEvidence({
      failureCode: sampleFailureCode
    }),
    null
  );
  assert.equal(
    validateSquareOauthFailureCodeEvidence({
      failureCode: null
    }),
    null
  );
  assert.equal(
    validateSquareOauthFailureCodeEvidence({
      failureCode: `  ${sampleFailureCode}  `
    }),
    "invalid_error_code_shape"
  );
  assert.equal(
    validateSquareOauthFailureCodeEvidence({
      failureCode: `\t${sampleFailureCode}\n`
    }),
    "invalid_error_code_shape"
  );
  assert.equal(
    validateSquareOauthFailureCodeEvidence({
      failureCode: "   "
    }),
    "invalid_error_code_shape"
  );
});

test("assertSquareOauthFailureCode rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertSquareOauthFailureCode(null), null);
  assert.equal(
    assertSquareOauthFailureCode(sampleFailureCode),
    sampleFailureCode
  );
  assert.throws(
    () => assertSquareOauthFailureCode(`  ${sampleFailureCode}  `),
    /failure code must be unpadded/i
  );
  assert.throws(
    () => assertSquareOauthFailureCode(`\t${sampleFailureCode}\n`),
    /failure code must be unpadded/i
  );
  assert.throws(
    () => assertSquareOauthFailureCode("   "),
    /failure code must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_square_oauth_failure_code_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on private\.square_oauth_flows[\s\S]*enforce_square_oauth_failure_code_padded_identity_key_evidence/
  );
  assert.match(migration, /Square OAuth failure code must be unpadded/);
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function private\.gmail_safe_error_code/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_fail_square_oauth/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_begin_square_oauth/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_complete_square_oauth/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_square_oauth_failure_code_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateSquareOauthFailureCodeEvidence/);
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
  assert.match(pgTap, /Square OAuth failure code must be unpadded/);
  assert.match(pgTap, /padded failure_code/);
  assert.match(pgTap, /tab\/newline-padded failure_code/);
  assert.match(pgTap, /trimmed failure_code/);
  assert.match(pgTap, /null failure_code/);
  assert.match(pgTap, /padded twin of an existing trimmed failure_code/);
  assert.match(pgTap, /whitespace-only failure_code/);
  assert.match(pgTap, /direct update rejects padded failure_code/);
  assert.match(pgTap, /direct update accepts trimmed failure_code/);
});
