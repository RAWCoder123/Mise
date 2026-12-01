import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertPurchaseDecisionSourceEventKey,
  validatePurchaseDecisionSourceEventKeyEvidence
} from "../services/domain/purchaseDecisionIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201010000_purchase_decision_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/purchase_decision_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/purchaseDecisionIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleSourceEventKey =
  "audit_log:e0000000-0000-4000-8000-000000000503";

test("validatePurchaseDecisionSourceEventKeyEvidence rejects padded keys", () => {
  assert.equal(
    validatePurchaseDecisionSourceEventKeyEvidence({
      sourceEventKey: sampleSourceEventKey
    }),
    null
  );
  assert.equal(
    validatePurchaseDecisionSourceEventKeyEvidence({
      sourceEventKey: `  ${sampleSourceEventKey}  `
    }),
    "invalid_source_event_key_shape"
  );
  assert.equal(
    validatePurchaseDecisionSourceEventKeyEvidence({
      sourceEventKey: `\t${sampleSourceEventKey}\n`
    }),
    "invalid_source_event_key_shape"
  );
});

test("assertPurchaseDecisionSourceEventKey rejects padded keys", () => {
  assert.throws(
    () => assertPurchaseDecisionSourceEventKey(`  ${sampleSourceEventKey}  `),
    /source event key must be non-blank and unpadded/i
  );
});

test("assertPurchaseDecisionSourceEventKey rejects tab/newline-padded keys", () => {
  assert.throws(
    () =>
      assertPurchaseDecisionSourceEventKey(`\t${sampleSourceEventKey}\n`),
    /source event key must be non-blank and unpadded/i
  );
});

test("assertPurchaseDecisionSourceEventKey accepts trimmed keys", () => {
  assert.equal(
    assertPurchaseDecisionSourceEventKey(sampleSourceEventKey),
    sampleSourceEventKey
  );
});

test("assertPurchaseDecisionSourceEventKey still rejects blank/whitespace keys", () => {
  assert.throws(
    () => assertPurchaseDecisionSourceEventKey("   "),
    /require a source event key/i
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_purchase_decision_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.purchase_decision_events[\s\S]*enforce_purchase_decision_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Purchase decision source event key must be non-blank and unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function private\.record_purchase_decision_base_event/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.record_purchase_decision_compensation/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.approve_purchase_recommendation/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_purchase_decision_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validatePurchaseDecisionSourceEventKeyEvidence/);
  assert.match(evidence, /invalid_source_event_key_shape/);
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
  assert.equal(planned, 8);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(
    pgTap,
    /Purchase decision source event key must be non-blank and unpadded/
  );
  assert.match(pgTap, /padded source_event_key/);
  assert.match(pgTap, /tab\/newline-padded source_event_key/);
  assert.match(pgTap, /trimmed identity keys/);
  assert.match(pgTap, /padded twin of an existing trimmed key/);
});
