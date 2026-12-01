import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertActivityEventTriggerReference,
  validateActivityEventTriggerReferenceEvidence
} from "../services/domain/activityEventTriggerReferenceIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201200000_activity_event_trigger_reference_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/activity_event_trigger_reference_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/activityEventTriggerReferenceIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleTriggerReference = "finding:stockout:item-1";

test("validateActivityEventTriggerReferenceEvidence rejects padded keys", () => {
  assert.equal(
    validateActivityEventTriggerReferenceEvidence({
      triggerReference: sampleTriggerReference
    }),
    null
  );
  assert.equal(
    validateActivityEventTriggerReferenceEvidence({
      triggerReference: null
    }),
    null
  );
  assert.equal(
    validateActivityEventTriggerReferenceEvidence({
      triggerReference: `  ${sampleTriggerReference}  `
    }),
    "invalid_trigger_reference_shape"
  );
  assert.equal(
    validateActivityEventTriggerReferenceEvidence({
      triggerReference: `\t${sampleTriggerReference}\n`
    }),
    "invalid_trigger_reference_shape"
  );
  assert.equal(
    validateActivityEventTriggerReferenceEvidence({
      triggerReference: "   "
    }),
    "invalid_trigger_reference_shape"
  );
});

test("assertActivityEventTriggerReference rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertActivityEventTriggerReference(null), null);
  assert.equal(
    assertActivityEventTriggerReference(sampleTriggerReference),
    sampleTriggerReference
  );
  assert.throws(
    () =>
      assertActivityEventTriggerReference(`  ${sampleTriggerReference}  `),
    /trigger reference must be unpadded/i
  );
  assert.throws(
    () =>
      assertActivityEventTriggerReference(`\t${sampleTriggerReference}\n`),
    /trigger reference must be unpadded/i
  );
  assert.throws(
    () => assertActivityEventTriggerReference("   "),
    /trigger reference must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_activity_event_trigger_reference_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.activity_events[\s\S]*enforce_activity_event_trigger_reference_padded_identity_key_evidence/
  );
  assert.match(migration, /Activity event trigger reference must be unpadded/);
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
    /revoke all on function private\.enforce_activity_event_trigger_reference_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateActivityEventTriggerReferenceEvidence/);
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
  assert.match(pgTap, /Activity event trigger reference must be unpadded/);
  assert.match(pgTap, /padded trigger_reference/);
  assert.match(pgTap, /tab\/newline-padded trigger_reference/);
  assert.match(pgTap, /trimmed trigger_reference/);
  assert.match(pgTap, /null trigger_reference/);
  assert.match(
    pgTap,
    /padded twin of an existing trimmed trigger_reference/
  );
  assert.match(pgTap, /whitespace-only trigger_reference/);
  assert.match(pgTap, /RPC padded trigger_reference still trims/);
  assert.match(pgTap, /RPC padded trigger_reference stores the trimmed identity/);
});
