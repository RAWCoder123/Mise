import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertMiseActionTriggerReference,
  validateMiseActionTriggerReferenceEvidence
} from "../services/domain/miseActionTriggerReferenceIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201180000_mise_action_trigger_reference_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/mise_action_trigger_reference_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/miseActionTriggerReferenceIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleTriggerReference = "finding:stockout:item-1";

test("validateMiseActionTriggerReferenceEvidence rejects padded keys", () => {
  assert.equal(
    validateMiseActionTriggerReferenceEvidence({
      triggerReference: sampleTriggerReference
    }),
    null
  );
  assert.equal(
    validateMiseActionTriggerReferenceEvidence({
      triggerReference: null
    }),
    null
  );
  assert.equal(
    validateMiseActionTriggerReferenceEvidence({
      triggerReference: `  ${sampleTriggerReference}  `
    }),
    "invalid_trigger_reference_shape"
  );
  assert.equal(
    validateMiseActionTriggerReferenceEvidence({
      triggerReference: `\t${sampleTriggerReference}\n`
    }),
    "invalid_trigger_reference_shape"
  );
  assert.equal(
    validateMiseActionTriggerReferenceEvidence({
      triggerReference: "   "
    }),
    "invalid_trigger_reference_shape"
  );
});

test("assertMiseActionTriggerReference rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertMiseActionTriggerReference(null), null);
  assert.equal(
    assertMiseActionTriggerReference(sampleTriggerReference),
    sampleTriggerReference
  );
  assert.throws(
    () =>
      assertMiseActionTriggerReference(`  ${sampleTriggerReference}  `),
    /trigger reference must be unpadded/i
  );
  assert.throws(
    () =>
      assertMiseActionTriggerReference(`\t${sampleTriggerReference}\n`),
    /trigger reference must be unpadded/i
  );
  assert.throws(
    () => assertMiseActionTriggerReference("   "),
    /trigger reference must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_mise_action_trigger_reference_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on public\.mise_actions[\s\S]*enforce_mise_action_trigger_reference_padded_identity_key_evidence/
  );
  assert.match(migration, /Mise action trigger reference must be unpadded/);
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
    /revoke all on function private\.enforce_mise_action_trigger_reference_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateMiseActionTriggerReferenceEvidence/);
  assert.match(evidence, /invalid_trigger_reference_shape/);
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
  assert.match(pgTap, /Mise action trigger reference must be unpadded/);
  assert.match(pgTap, /padded trigger_reference/);
  assert.match(pgTap, /tab\/newline-padded trigger_reference/);
  assert.match(pgTap, /trimmed trigger_reference/);
  assert.match(pgTap, /null trigger_reference/);
  assert.match(
    pgTap,
    /padded twin of an existing trimmed trigger_reference/
  );
  assert.match(pgTap, /whitespace-only trigger_reference/);
  assert.match(pgTap, /direct update rejects padded trigger_reference/);
  assert.match(pgTap, /direct update accepts trimmed trigger_reference/);
});
