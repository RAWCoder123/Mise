import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertMiseActionTriggerType,
  validateMiseActionTriggerTypeEvidence
} from "../services/domain/miseActionTriggerTypeIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261202090000_mise_action_trigger_type_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/mise_action_trigger_type_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/miseActionTriggerTypeIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleTriggerType = "supplier_order_drafted";

test("validateMiseActionTriggerTypeEvidence rejects padded keys", () => {
  assert.equal(
    validateMiseActionTriggerTypeEvidence({
      triggerType: sampleTriggerType
    }),
    null
  );
  assert.equal(
    validateMiseActionTriggerTypeEvidence({
      triggerType: null
    }),
    null
  );
  assert.equal(
    validateMiseActionTriggerTypeEvidence({
      triggerType: `  ${sampleTriggerType}  `
    }),
    "invalid_identity_key_shape"
  );
  assert.equal(
    validateMiseActionTriggerTypeEvidence({
      triggerType: `\t${sampleTriggerType}\n`
    }),
    "invalid_identity_key_shape"
  );
  assert.equal(
    validateMiseActionTriggerTypeEvidence({
      triggerType: "   "
    }),
    "invalid_identity_key_shape"
  );
});

test("assertMiseActionTriggerType rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertMiseActionTriggerType(null), null);
  assert.equal(
    assertMiseActionTriggerType(sampleTriggerType),
    sampleTriggerType
  );
  assert.throws(
    () => assertMiseActionTriggerType(`  ${sampleTriggerType}  `),
    /trigger type must be unpadded/i
  );
  assert.throws(
    () => assertMiseActionTriggerType(`\t${sampleTriggerType}\n`),
    /trigger type must be unpadded/i
  );
  assert.throws(
    () => assertMiseActionTriggerType("   "),
    /trigger type must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_mise_action_trigger_type_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on public\.mise_actions[\s\S]*enforce_mise_action_trigger_type_padded_identity_key_evidence/
  );
  assert.match(migration, /Mise action trigger type must be unpadded/);
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function public\.decide_mise_action/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_record_mise_action_failure/i
  );
  assert.doesNotMatch(migration, /trigger_reference <> btrim/i);
  assert.match(
    migration,
    /revoke all on function private\.enforce_mise_action_trigger_type_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateMiseActionTriggerTypeEvidence/);
  assert.match(evidence, /invalid_identity_key_shape/);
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
  assert.match(pgTap, /Mise action trigger type must be unpadded/);
  assert.match(pgTap, /padded trigger_type/);
  assert.match(pgTap, /tab\/newline-padded trigger_type/);
  assert.match(pgTap, /trimmed trigger_type/);
  assert.match(pgTap, /null trigger_type/);
  assert.match(pgTap, /padded twin of an existing trimmed trigger_type/);
  assert.match(pgTap, /whitespace-only trigger_type/);
  assert.match(pgTap, /direct update rejects padded trigger_type/);
  assert.match(pgTap, /direct update accepts trimmed trigger_type/);
});
