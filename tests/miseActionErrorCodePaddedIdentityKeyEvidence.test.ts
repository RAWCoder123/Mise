import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertMiseActionErrorCode,
  validateMiseActionErrorCodeEvidence
} from "../services/domain/miseActionErrorCodeIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261202010000_mise_action_error_code_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/mise_action_error_code_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/miseActionErrorCodeIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleErrorCode = "supplier_email_outcome_unknown";

test("validateMiseActionErrorCodeEvidence rejects padded keys", () => {
  assert.equal(
    validateMiseActionErrorCodeEvidence({
      errorCode: sampleErrorCode
    }),
    null
  );
  assert.equal(
    validateMiseActionErrorCodeEvidence({
      errorCode: null
    }),
    null
  );
  assert.equal(
    validateMiseActionErrorCodeEvidence({
      errorCode: `  ${sampleErrorCode}  `
    }),
    "invalid_error_code_shape"
  );
  assert.equal(
    validateMiseActionErrorCodeEvidence({
      errorCode: `\t${sampleErrorCode}\n`
    }),
    "invalid_error_code_shape"
  );
  assert.equal(
    validateMiseActionErrorCodeEvidence({
      errorCode: "   "
    }),
    "invalid_error_code_shape"
  );
});

test("assertMiseActionErrorCode rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertMiseActionErrorCode(null), null);
  assert.equal(assertMiseActionErrorCode(sampleErrorCode), sampleErrorCode);
  assert.throws(
    () => assertMiseActionErrorCode(`  ${sampleErrorCode}  `),
    /error code must be unpadded/i
  );
  assert.throws(
    () => assertMiseActionErrorCode(`\t${sampleErrorCode}\n`),
    /error code must be unpadded/i
  );
  assert.throws(
    () => assertMiseActionErrorCode("   "),
    /error code must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_mise_action_error_code_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on public\.mise_actions[\s\S]*enforce_mise_action_error_code_padded_identity_key_evidence/
  );
  assert.match(migration, /Mise action error code must be unpadded/);
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function public\.decide_mise_action/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_record_mise_action_failure/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_mise_action_error_code_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateMiseActionErrorCodeEvidence/);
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
  assert.match(pgTap, /Mise action error code must be unpadded/);
  assert.match(pgTap, /padded error_code/);
  assert.match(pgTap, /tab\/newline-padded error_code/);
  assert.match(pgTap, /trimmed error_code/);
  assert.match(pgTap, /null error_code/);
  assert.match(pgTap, /padded twin of an existing trimmed error_code/);
  assert.match(pgTap, /whitespace-only error_code/);
  assert.match(pgTap, /direct update rejects padded error_code/);
  assert.match(pgTap, /direct update accepts trimmed error_code/);
});
