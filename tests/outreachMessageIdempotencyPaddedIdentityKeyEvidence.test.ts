import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertOutreachMessageIdempotencyKey,
  validateOutreachMessageIdempotencyKeyEvidence
} from "../services/domain/outreachMessageIdempotencyIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201120000_outreach_message_idempotency_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_message_idempotency_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/outreachMessageIdempotencyIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleIdempotencyKey = "outreach_2KhT9paddedIdentity01";

test("validateOutreachMessageIdempotencyKeyEvidence rejects padded keys", () => {
  assert.equal(
    validateOutreachMessageIdempotencyKeyEvidence({
      idempotencyKey: sampleIdempotencyKey
    }),
    null
  );
  assert.equal(
    validateOutreachMessageIdempotencyKeyEvidence({
      idempotencyKey: `  ${sampleIdempotencyKey}  `
    }),
    "invalid_idempotency_key_shape"
  );
  assert.equal(
    validateOutreachMessageIdempotencyKeyEvidence({
      idempotencyKey: `\t${sampleIdempotencyKey}\n`
    }),
    "invalid_idempotency_key_shape"
  );
  assert.equal(
    validateOutreachMessageIdempotencyKeyEvidence({
      idempotencyKey: "   "
    }),
    "invalid_idempotency_key_shape"
  );
});

test("assertOutreachMessageIdempotencyKey rejects padded keys and accepts trimmed", () => {
  assert.equal(
    assertOutreachMessageIdempotencyKey(sampleIdempotencyKey),
    sampleIdempotencyKey
  );
  assert.throws(
    () =>
      assertOutreachMessageIdempotencyKey(`  ${sampleIdempotencyKey}  `),
    /idempotency key must be unpadded/i
  );
  assert.throws(
    () =>
      assertOutreachMessageIdempotencyKey(`\t${sampleIdempotencyKey}\n`),
    /idempotency key must be unpadded/i
  );
  assert.throws(
    () => assertOutreachMessageIdempotencyKey("   "),
    /idempotency key must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_message_idempotency_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on public\.outreach_messages[\s\S]*enforce_outreach_message_idempotency_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Outreach message idempotency key must be unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /supabase\/functions\/outreach-agent/i
  );
  assert.doesNotMatch(
    migration,
    /supabase\/functions\/outreach-webhook/i
  );
  assert.doesNotMatch(migration, /alter table public\.outreach_events/i);
  assert.doesNotMatch(migration, /provider_message_id/);
  assert.match(
    migration,
    /revoke all on function private\.enforce_outreach_message_idempotency_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateOutreachMessageIdempotencyKeyEvidence/);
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
  assert.equal(planned, 11);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(
    pgTap,
    /Outreach message idempotency key must be unpadded/
  );
  assert.match(pgTap, /padded idempotency_key/);
  assert.match(pgTap, /tab\/newline-padded idempotency_key/);
  assert.match(pgTap, /trimmed idempotency_key/);
  assert.match(pgTap, /default-minted idempotency_key/);
  assert.match(pgTap, /padded twin of an existing trimmed idempotency_key/);
  assert.match(pgTap, /whitespace-only idempotency_key/);
  assert.match(pgTap, /direct update rejects padded idempotency_key/);
  assert.match(pgTap, /direct update accepts trimmed idempotency_key/);
});
