import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertActivityEventSequenceId,
  validateActivityEventSequenceIdEvidence
} from "../services/domain/activityEventSequenceIdIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201230000_activity_event_sequence_id_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/activity_event_sequence_id_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/activityEventSequenceIdIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleSequenceId = "recalculation:2026-08-05:close";

test("validateActivityEventSequenceIdEvidence rejects padded keys", () => {
  assert.equal(
    validateActivityEventSequenceIdEvidence({
      sequenceId: sampleSequenceId
    }),
    null
  );
  assert.equal(
    validateActivityEventSequenceIdEvidence({
      sequenceId: null
    }),
    null
  );
  assert.equal(
    validateActivityEventSequenceIdEvidence({
      sequenceId: `  ${sampleSequenceId}  `
    }),
    "invalid_sequence_id_shape"
  );
  assert.equal(
    validateActivityEventSequenceIdEvidence({
      sequenceId: `\t${sampleSequenceId}\n`
    }),
    "invalid_sequence_id_shape"
  );
  assert.equal(
    validateActivityEventSequenceIdEvidence({
      sequenceId: "   "
    }),
    "invalid_sequence_id_shape"
  );
});

test("assertActivityEventSequenceId rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertActivityEventSequenceId(null), null);
  assert.equal(
    assertActivityEventSequenceId(sampleSequenceId),
    sampleSequenceId
  );
  assert.throws(
    () => assertActivityEventSequenceId(`  ${sampleSequenceId}  `),
    /sequence id must be unpadded/i
  );
  assert.throws(
    () => assertActivityEventSequenceId(`\t${sampleSequenceId}\n`),
    /sequence id must be unpadded/i
  );
  assert.throws(
    () => assertActivityEventSequenceId("   "),
    /sequence id must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_activity_event_sequence_id_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.activity_events[\s\S]*enforce_activity_event_sequence_id_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Activity event sequence id must be unpadded/
  );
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
    /revoke all on function private\.enforce_activity_event_sequence_id_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateActivityEventSequenceIdEvidence/);
  assert.match(evidence, /invalid_sequence_id_shape/);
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
  assert.match(pgTap, /Activity event sequence id must be unpadded/);
  assert.match(pgTap, /padded sequence_id/);
  assert.match(pgTap, /tab\/newline-padded sequence_id/);
  assert.match(pgTap, /trimmed sequence_id/);
  assert.match(pgTap, /null sequence_id/);
  assert.match(
    pgTap,
    /padded twin of an existing trimmed sequence_id/
  );
  assert.match(pgTap, /whitespace-only sequence_id/);
  assert.match(pgTap, /RPC padded sequence_id still trims/);
  assert.match(
    pgTap,
    /RPC padded sequence_id stores the trimmed identity/
  );
});
