import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertMiseActionRollbackReference,
  validateMiseActionRollbackReferenceEvidence
} from "../services/domain/miseActionRollbackReferenceIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201190000_mise_action_rollback_reference_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/mise_action_rollback_reference_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/miseActionRollbackReferenceIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleRollbackReference = "reversal:action:item-1";

test("validateMiseActionRollbackReferenceEvidence rejects padded keys", () => {
  assert.equal(
    validateMiseActionRollbackReferenceEvidence({
      rollbackReference: sampleRollbackReference
    }),
    null
  );
  assert.equal(
    validateMiseActionRollbackReferenceEvidence({
      rollbackReference: null
    }),
    null
  );
  assert.equal(
    validateMiseActionRollbackReferenceEvidence({
      rollbackReference: `  ${sampleRollbackReference}  `
    }),
    "invalid_rollback_reference_shape"
  );
  assert.equal(
    validateMiseActionRollbackReferenceEvidence({
      rollbackReference: `\t${sampleRollbackReference}\n`
    }),
    "invalid_rollback_reference_shape"
  );
  assert.equal(
    validateMiseActionRollbackReferenceEvidence({
      rollbackReference: "   "
    }),
    "invalid_rollback_reference_shape"
  );
});

test("assertMiseActionRollbackReference rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertMiseActionRollbackReference(null), null);
  assert.equal(
    assertMiseActionRollbackReference(sampleRollbackReference),
    sampleRollbackReference
  );
  assert.throws(
    () =>
      assertMiseActionRollbackReference(`  ${sampleRollbackReference}  `),
    /rollback reference must be unpadded/i
  );
  assert.throws(
    () =>
      assertMiseActionRollbackReference(`\t${sampleRollbackReference}\n`),
    /rollback reference must be unpadded/i
  );
  assert.throws(
    () => assertMiseActionRollbackReference("   "),
    /rollback reference must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_mise_action_rollback_reference_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on public\.mise_actions[\s\S]*enforce_mise_action_rollback_reference_padded_identity_key_evidence/
  );
  assert.match(migration, /Mise action rollback reference must be unpadded/);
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
    /revoke all on function private\.enforce_mise_action_rollback_reference_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateMiseActionRollbackReferenceEvidence/);
  assert.match(evidence, /invalid_rollback_reference_shape/);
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
  assert.match(pgTap, /Mise action rollback reference must be unpadded/);
  assert.match(pgTap, /padded rollback_reference/);
  assert.match(pgTap, /tab\/newline-padded rollback_reference/);
  assert.match(pgTap, /trimmed rollback_reference/);
  assert.match(pgTap, /null rollback_reference/);
  assert.match(
    pgTap,
    /padded twin of an existing trimmed rollback_reference/
  );
  assert.match(pgTap, /whitespace-only rollback_reference/);
  assert.match(pgTap, /direct update rejects padded rollback_reference/);
  assert.match(pgTap, /direct update accepts trimmed rollback_reference/);
});
