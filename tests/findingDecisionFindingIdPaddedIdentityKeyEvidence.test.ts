import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertFindingDecisionFindingId,
  validateFindingDecisionFindingIdEvidence
} from "../services/domain/findingDecisionFindingIdIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261202050000_finding_decision_finding_id_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/finding_decision_finding_id_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/findingDecisionFindingIdIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleFindingId = "finding:inventory:onions";

test("validateFindingDecisionFindingIdEvidence rejects padded keys", () => {
  assert.equal(
    validateFindingDecisionFindingIdEvidence({
      findingId: sampleFindingId
    }),
    null
  );
  assert.equal(
    validateFindingDecisionFindingIdEvidence({
      findingId: `  ${sampleFindingId}  `
    }),
    "invalid_identity_key_shape"
  );
  assert.equal(
    validateFindingDecisionFindingIdEvidence({
      findingId: `\t${sampleFindingId}\n`
    }),
    "invalid_identity_key_shape"
  );
  assert.equal(
    validateFindingDecisionFindingIdEvidence({
      findingId: "   "
    }),
    "invalid_identity_key_shape"
  );
});

test("assertFindingDecisionFindingId rejects padded keys and accepts trimmed", () => {
  assert.equal(
    assertFindingDecisionFindingId(sampleFindingId),
    sampleFindingId
  );
  assert.throws(
    () => assertFindingDecisionFindingId(`  ${sampleFindingId}  `),
    /finding id must be unpadded/i
  );
  assert.throws(
    () => assertFindingDecisionFindingId(`\t${sampleFindingId}\n`),
    /finding id must be unpadded/i
  );
  assert.throws(
    () => assertFindingDecisionFindingId("   "),
    /finding id must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT padded finding_id identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_finding_decision_finding_id_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.operational_finding_decisions[\s\S]*enforce_finding_decision_finding_id_padded_identity_key_evidence/
  );
  assert.match(migration, /Finding decision finding id must be unpadded/);
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function public\.record_operational_finding_decision/i
  );
  assert.doesNotMatch(migration, /client_event_id <> btrim/i);
  assert.doesNotMatch(migration, /idempotency_key <> btrim/i);
  assert.match(
    migration,
    /revoke all on function private\.enforce_finding_decision_finding_id_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateFindingDecisionFindingIdEvidence/);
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
  assert.match(pgTap, /Finding decision finding id must be unpadded/);
  assert.match(pgTap, /padded finding_id/);
  assert.match(pgTap, /tab\/newline-padded finding_id/);
  assert.match(pgTap, /trimmed finding_id/);
  assert.match(pgTap, /RPC padded finding_id still trims/);
  assert.match(pgTap, /padded twin of an existing trimmed finding_id/);
  assert.match(pgTap, /second trimmed finding_id/);
});
