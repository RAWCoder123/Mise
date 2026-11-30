import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertRecalculationCycleKey,
  assertRecalculationIdempotencyKey,
  validateRecalculationCycleKeyEvidence,
  validateRecalculationIdempotencyKeyEvidence
} from "../services/domain/recalculationIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261130230000_recalculation_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/recalculation_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/recalculationIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleCycleKey =
  "recalc:e0000000-0000-4000-8000-00000000000e:2026-11-30:daily_open";
const sampleIdempotencyKey = `${sampleCycleKey}:attempt-1`;

test("validateRecalculationCycleKeyEvidence rejects padded cycle keys", () => {
  assert.equal(
    validateRecalculationCycleKeyEvidence({ cycleKey: sampleCycleKey }),
    null
  );
  assert.equal(
    validateRecalculationCycleKeyEvidence({
      cycleKey: `  ${sampleCycleKey}  `
    }),
    "invalid_cycle_key_shape"
  );
  assert.equal(
    validateRecalculationCycleKeyEvidence({
      cycleKey: `\t${sampleCycleKey}\n`
    }),
    "invalid_cycle_key_shape"
  );
});

test("validateRecalculationIdempotencyKeyEvidence rejects padded idempotency keys", () => {
  assert.equal(
    validateRecalculationIdempotencyKeyEvidence({
      idempotencyKey: sampleIdempotencyKey
    }),
    null
  );
  assert.equal(
    validateRecalculationIdempotencyKeyEvidence({
      idempotencyKey: `  ${sampleIdempotencyKey}  `
    }),
    "invalid_idempotency_key_shape"
  );
});

test("assertRecalculationCycleKey rejects padded keys", () => {
  assert.throws(
    () => assertRecalculationCycleKey(`  ${sampleCycleKey}  `),
    /cycle key must be non-blank and unpadded/i
  );
});

test("assertRecalculationIdempotencyKey rejects padded keys", () => {
  assert.throws(
    () => assertRecalculationIdempotencyKey(`  ${sampleIdempotencyKey}  `),
    /idempotency key must be non-blank and unpadded/i
  );
});

test("assert helpers accept trimmed keys and still reject blank keys", () => {
  assert.equal(assertRecalculationCycleKey(sampleCycleKey), sampleCycleKey);
  assert.equal(
    assertRecalculationIdempotencyKey(sampleIdempotencyKey),
    sampleIdempotencyKey
  );
  assert.throws(
    () => assertRecalculationCycleKey("   "),
    /require a cycle key/i
  );
  assert.throws(
    () => assertRecalculationIdempotencyKey("   "),
    /require an idempotency key/i
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_recalculation_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.recalculation_runs[\s\S]*enforce_recalculation_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Recalculation run cycle key must be non-blank and unpadded/
  );
  assert.match(
    migration,
    /Recalculation run idempotency key must be non-blank and unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function public\.record_recalculation_run/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_recalculation_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateRecalculationCycleKeyEvidence/);
  assert.match(domain, /validateRecalculationIdempotencyKeyEvidence/);
  assert.match(evidence, /invalid_cycle_key_shape/);
  assert.match(evidence, /invalid_idempotency_key_shape/);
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
  assert.equal(planned, 10);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(
    pgTap,
    /Recalculation run cycle key must be non-blank and unpadded/
  );
  assert.match(
    pgTap,
    /Recalculation run idempotency key must be non-blank and unpadded/
  );
  assert.match(pgTap, /padded cycle_key/);
  assert.match(pgTap, /padded idempotency_key/);
  assert.match(pgTap, /tab\/newline-padded cycle_key/);
  assert.match(pgTap, /RPC padded identity keys still trim/);
  assert.match(pgTap, /trimmed identity keys/);
});
