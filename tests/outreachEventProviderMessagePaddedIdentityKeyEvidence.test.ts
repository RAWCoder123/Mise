import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertOutreachEventProviderMessageId,
  validateOutreachEventProviderMessageIdEvidence
} from "../services/domain/outreachEventProviderMessageIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201140000_outreach_event_provider_message_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_event_provider_message_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/outreachEventProviderMessageIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleProviderMessageId = "re_2KhT9paddedIdentity01";

test("validateOutreachEventProviderMessageIdEvidence rejects padded keys", () => {
  assert.equal(
    validateOutreachEventProviderMessageIdEvidence({
      providerMessageId: sampleProviderMessageId
    }),
    null
  );
  assert.equal(
    validateOutreachEventProviderMessageIdEvidence({
      providerMessageId: null
    }),
    null
  );
  assert.equal(
    validateOutreachEventProviderMessageIdEvidence({
      providerMessageId: `  ${sampleProviderMessageId}  `
    }),
    "invalid_provider_message_id_shape"
  );
  assert.equal(
    validateOutreachEventProviderMessageIdEvidence({
      providerMessageId: `\t${sampleProviderMessageId}\n`
    }),
    "invalid_provider_message_id_shape"
  );
  assert.equal(
    validateOutreachEventProviderMessageIdEvidence({
      providerMessageId: "   "
    }),
    "invalid_provider_message_id_shape"
  );
});

test("assertOutreachEventProviderMessageId rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertOutreachEventProviderMessageId(null), null);
  assert.equal(
    assertOutreachEventProviderMessageId(sampleProviderMessageId),
    sampleProviderMessageId
  );
  assert.throws(
    () =>
      assertOutreachEventProviderMessageId(`  ${sampleProviderMessageId}  `),
    /provider message id must be unpadded/i
  );
  assert.throws(
    () =>
      assertOutreachEventProviderMessageId(`\t${sampleProviderMessageId}\n`),
    /provider message id must be unpadded/i
  );
  assert.throws(
    () => assertOutreachEventProviderMessageId("   "),
    /provider message id must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_event_provider_message_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on public\.outreach_events[\s\S]*enforce_outreach_event_provider_message_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Outreach event provider message id must be unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /supabase\/functions\/outreach-webhook/i
  );
  assert.doesNotMatch(
    migration,
    /supabase\/functions\/outreach-agent/i
  );
  assert.doesNotMatch(migration, /alter table public\.outreach_messages/i);
  assert.doesNotMatch(migration, /provider_event_id/);
  assert.doesNotMatch(migration, /event_type/);
  assert.match(
    migration,
    /revoke all on function private\.enforce_outreach_event_provider_message_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateOutreachEventProviderMessageIdEvidence/);
  assert.match(evidence, /invalid_provider_message_id_shape/);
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
    /Outreach event provider message id must be unpadded/
  );
  assert.match(pgTap, /padded provider_message_id/);
  assert.match(pgTap, /tab\/newline-padded provider_message_id/);
  assert.match(pgTap, /trimmed provider_message_id/);
  assert.match(pgTap, /null provider_message_id/);
  assert.match(pgTap, /padded twin of an existing trimmed provider_message_id/);
  assert.match(pgTap, /whitespace-only provider_message_id/);
  assert.match(pgTap, /direct update rejects padded provider_message_id/);
  assert.match(pgTap, /direct update accepts trimmed provider_message_id/);
});
