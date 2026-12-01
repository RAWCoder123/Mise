import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertOutreachMessageProviderMessageId,
  validateOutreachMessageProviderMessageIdEvidence
} from "../services/domain/outreachMessageProviderMessageIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201110000_outreach_message_provider_message_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_message_provider_message_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/outreachMessageProviderMessageIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleProviderMessageId = "re_2KhT9paddedIdentity01";

test("validateOutreachMessageProviderMessageIdEvidence rejects padded keys", () => {
  assert.equal(
    validateOutreachMessageProviderMessageIdEvidence({
      providerMessageId: sampleProviderMessageId
    }),
    null
  );
  assert.equal(
    validateOutreachMessageProviderMessageIdEvidence({
      providerMessageId: null
    }),
    null
  );
  assert.equal(
    validateOutreachMessageProviderMessageIdEvidence({
      providerMessageId: `  ${sampleProviderMessageId}  `
    }),
    "invalid_provider_message_id_shape"
  );
  assert.equal(
    validateOutreachMessageProviderMessageIdEvidence({
      providerMessageId: `\t${sampleProviderMessageId}\n`
    }),
    "invalid_provider_message_id_shape"
  );
  assert.equal(
    validateOutreachMessageProviderMessageIdEvidence({
      providerMessageId: "   "
    }),
    "invalid_provider_message_id_shape"
  );
});

test("assertOutreachMessageProviderMessageId rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertOutreachMessageProviderMessageId(null), null);
  assert.equal(
    assertOutreachMessageProviderMessageId(sampleProviderMessageId),
    sampleProviderMessageId
  );
  assert.throws(
    () =>
      assertOutreachMessageProviderMessageId(
        `  ${sampleProviderMessageId}  `
      ),
    /provider message id must be unpadded/i
  );
  assert.throws(
    () =>
      assertOutreachMessageProviderMessageId(
        `\t${sampleProviderMessageId}\n`
      ),
    /provider message id must be unpadded/i
  );
  assert.throws(
    () => assertOutreachMessageProviderMessageId("   "),
    /provider message id must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_message_provider_message_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on public\.outreach_messages[\s\S]*enforce_outreach_message_provider_message_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Outreach message provider message id must be unpadded/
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
  assert.doesNotMatch(migration, /idempotency_key/);
  assert.match(
    migration,
    /revoke all on function private\.enforce_outreach_message_provider_message_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateOutreachMessageProviderMessageIdEvidence/);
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
    /Outreach message provider message id must be unpadded/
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
