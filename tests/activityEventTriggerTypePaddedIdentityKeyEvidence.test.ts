import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertActivityEventTriggerType,
  validateActivityEventTriggerTypeEvidence
} from "../services/domain/activityEventTriggerTypeIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261202060000_activity_event_trigger_type_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/activity_event_trigger_type_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/activityEventTriggerTypeIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleTriggerType = "inventory_risk";

test("validateActivityEventTriggerTypeEvidence rejects padded keys", () => {
  assert.equal(
    validateActivityEventTriggerTypeEvidence({
      triggerType: sampleTriggerType
    }),
    null
  );
  assert.equal(
    validateActivityEventTriggerTypeEvidence({
      triggerType: `  ${sampleTriggerType}  `
    }),
    "invalid_identity_key_shape"
  );
  assert.equal(
    validateActivityEventTriggerTypeEvidence({
      triggerType: `\t${sampleTriggerType}\n`
    }),
    "invalid_identity_key_shape"
  );
  assert.equal(
    validateActivityEventTriggerTypeEvidence({
      triggerType: "   "
    }),
    "invalid_identity_key_shape"
  );
});

test("assertActivityEventTriggerType rejects padded keys and accepts trimmed", () => {
  assert.equal(
    assertActivityEventTriggerType(sampleTriggerType),
    sampleTriggerType
  );
  assert.throws(
    () => assertActivityEventTriggerType(`  ${sampleTriggerType}  `),
    /trigger type must be unpadded/i
  );
  assert.throws(
    () => assertActivityEventTriggerType(`\t${sampleTriggerType}\n`),
    /trigger type must be unpadded/i
  );
  assert.throws(
    () => assertActivityEventTriggerType("   "),
    /trigger type must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT padded trigger_type identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_activity_event_trigger_type_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.activity_events[\s\S]*enforce_activity_event_trigger_type_padded_identity_key_evidence/
  );
  assert.match(migration, /Activity event trigger type must be unpadded/);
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
    /revoke all on function private\.enforce_activity_event_trigger_type_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateActivityEventTriggerTypeEvidence/);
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
  assert.match(pgTap, /Activity event trigger type must be unpadded/);
  assert.match(pgTap, /padded trigger_type/);
  assert.match(pgTap, /tab\/newline-padded trigger_type/);
  assert.match(pgTap, /trimmed trigger_type/);
  assert.match(pgTap, /RPC padded trigger_type still trims/);
  assert.match(pgTap, /padded twin of an existing trimmed trigger_type/);
  assert.match(pgTap, /second trimmed trigger_type/);
});
