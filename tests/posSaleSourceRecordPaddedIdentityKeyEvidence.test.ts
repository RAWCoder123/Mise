import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertPosSaleSourceRecordId,
  validatePosSaleSourceRecordIdEvidence
} from "../services/domain/posSaleSourceRecordIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201060000_pos_sale_source_record_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/pos_sale_source_record_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/posSaleSourceRecordIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleSourceRecordId = "square_order-1_line-1";

test("validatePosSaleSourceRecordIdEvidence rejects padded keys", () => {
  assert.equal(
    validatePosSaleSourceRecordIdEvidence({
      sourceRecordId: sampleSourceRecordId
    }),
    null
  );
  assert.equal(
    validatePosSaleSourceRecordIdEvidence({
      sourceRecordId: null
    }),
    null
  );
  assert.equal(
    validatePosSaleSourceRecordIdEvidence({
      sourceRecordId: `  ${sampleSourceRecordId}  `
    }),
    "invalid_source_record_id_shape"
  );
  assert.equal(
    validatePosSaleSourceRecordIdEvidence({
      sourceRecordId: `\t${sampleSourceRecordId}\n`
    }),
    "invalid_source_record_id_shape"
  );
  assert.equal(
    validatePosSaleSourceRecordIdEvidence({
      sourceRecordId: "   "
    }),
    "invalid_source_record_id_shape"
  );
});

test("assertPosSaleSourceRecordId rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertPosSaleSourceRecordId(null), null);
  assert.equal(
    assertPosSaleSourceRecordId(sampleSourceRecordId),
    sampleSourceRecordId
  );
  assert.throws(
    () => assertPosSaleSourceRecordId(`  ${sampleSourceRecordId}  `),
    /source record id must be unpadded/i
  );
  assert.throws(
    () => assertPosSaleSourceRecordId(`\t${sampleSourceRecordId}\n`),
    /source record id must be unpadded/i
  );
  assert.throws(
    () => assertPosSaleSourceRecordId("   "),
    /source record id must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_pos_sale_source_record_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.pos_sales[\s\S]*enforce_pos_sale_source_record_padded_identity_key_evidence/
  );
  assert.match(migration, /POS sale source record id must be unpadded/);
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function private\.complete_square_oauth/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.service_apply_square_sync_result/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_pos_sale_source_record_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validatePosSaleSourceRecordIdEvidence/);
  assert.match(evidence, /invalid_source_record_id_shape/);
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
  assert.equal(planned, 9);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /POS sale source record id must be unpadded/);
  assert.match(pgTap, /padded source_record_id/);
  assert.match(pgTap, /tab\/newline-padded source_record_id/);
  assert.match(pgTap, /trimmed source_record_id/);
  assert.match(pgTap, /null source_record_id/);
  assert.match(pgTap, /padded twin of an existing trimmed source_record_id/);
  assert.match(pgTap, /whitespace-only source_record_id/);
});
