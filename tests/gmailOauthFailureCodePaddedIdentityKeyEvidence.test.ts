import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertGmailOauthFailureCode,
  validateGmailOauthFailureCodeEvidence
} from "../services/domain/gmailOauthFailureCodeIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261202030000_gmail_oauth_failure_code_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/gmail_oauth_failure_code_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/gmailOauthFailureCodeIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleFailureCode = "provider_denied";

test("validateGmailOauthFailureCodeEvidence rejects padded keys", () => {
  assert.equal(
    validateGmailOauthFailureCodeEvidence({
      failureCode: sampleFailureCode
    }),
    null
  );
  assert.equal(
    validateGmailOauthFailureCodeEvidence({
      failureCode: null
    }),
    null
  );
  assert.equal(
    validateGmailOauthFailureCodeEvidence({
      failureCode: `  ${sampleFailureCode}  `
    }),
    "invalid_error_code_shape"
  );
  assert.equal(
    validateGmailOauthFailureCodeEvidence({
      failureCode: `\t${sampleFailureCode}\n`
    }),
    "invalid_error_code_shape"
  );
  assert.equal(
    validateGmailOauthFailureCodeEvidence({
      failureCode: "   "
    }),
    "invalid_error_code_shape"
  );
});

test("assertGmailOauthFailureCode rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertGmailOauthFailureCode(null), null);
  assert.equal(
    assertGmailOauthFailureCode(sampleFailureCode),
    sampleFailureCode
  );
  assert.throws(
    () => assertGmailOauthFailureCode(`  ${sampleFailureCode}  `),
    /failure code must be unpadded/i
  );
  assert.throws(
    () => assertGmailOauthFailureCode(`\t${sampleFailureCode}\n`),
    /failure code must be unpadded/i
  );
  assert.throws(
    () => assertGmailOauthFailureCode("   "),
    /failure code must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_gmail_oauth_failure_code_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on private\.gmail_oauth_flows[\s\S]*enforce_gmail_oauth_failure_code_padded_identity_key_evidence/
  );
  assert.match(migration, /Gmail OAuth failure code must be unpadded/);
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function private\.gmail_safe_error_code/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_fail_gmail_oauth/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_begin_gmail_oauth/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_complete_gmail_oauth/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_gmail_oauth_failure_code_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateGmailOauthFailureCodeEvidence/);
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
  assert.match(pgTap, /Gmail OAuth failure code must be unpadded/);
  assert.match(pgTap, /padded failure_code/);
  assert.match(pgTap, /tab\/newline-padded failure_code/);
  assert.match(pgTap, /trimmed failure_code/);
  assert.match(pgTap, /null failure_code/);
  assert.match(pgTap, /padded twin of an existing trimmed failure_code/);
  assert.match(pgTap, /whitespace-only failure_code/);
  assert.match(pgTap, /direct update rejects padded failure_code/);
  assert.match(pgTap, /direct update accepts trimmed failure_code/);
});
