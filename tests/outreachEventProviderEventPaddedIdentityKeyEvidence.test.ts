import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertOutreachEventProviderEventId,
  validateOutreachEventProviderEventIdEvidence
} from "../services/domain/outreachEventProviderEventIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201130000_outreach_event_provider_event_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_event_provider_event_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/outreachEventProviderEventIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleProviderEventId = "msg_2KhT9paddedIdentity01";

test("validateOutreachEventProviderEventIdEvidence rejects padded keys", () => {
  assert.equal(
    validateOutreachEventProviderEventIdEvidence({
      providerEventId: sampleProviderEventId
    }),
    null
  );
  assert.equal(
    validateOutreachEventProviderEventIdEvidence({
      providerEventId: `  ${sampleProviderEventId}  `
    }),
    "invalid_provider_event_id_shape"
  );
  assert.equal(
    validateOutreachEventProviderEventIdEvidence({
      providerEventId: `\t${sampleProviderEventId}\n`
    }),
    "invalid_provider_event_id_shape"
  );
  assert.equal(
    validateOutreachEventProviderEventIdEvidence({
      providerEventId: "   "
    }),
    "invalid_provider_event_id_shape"
  );
});

test("assertOutreachEventProviderEventId rejects padded keys and accepts trimmed", () => {
  assert.equal(
    assertOutreachEventProviderEventId(sampleProviderEventId),
    sampleProviderEventId
  );
  assert.throws(
    () =>
      assertOutreachEventProviderEventId(`  ${sampleProviderEventId}  `),
    /provider event id must be unpadded/i
  );
  assert.throws(
    () =>
      assertOutreachEventProviderEventId(`\t${sampleProviderEventId}\n`),
    /provider event id must be unpadded/i
  );
  assert.throws(
    () => assertOutreachEventProviderEventId("   "),
    /provider event id must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_event_provider_event_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on public\.outreach_events[\s\S]*enforce_outreach_event_provider_event_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Outreach event provider event id must be unpadded/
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
  assert.doesNotMatch(migration, /provider_message_id/);
  assert.doesNotMatch(migration, /event_type/);
  assert.match(
    migration,
    /revoke all on function private\.enforce_outreach_event_provider_event_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateOutreachEventProviderEventIdEvidence/);
  assert.match(evidence, /invalid_provider_event_id_shape/);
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
    /Outreach event provider event id must be unpadded/
  );
  assert.match(pgTap, /padded provider_event_id/);
  assert.match(pgTap, /tab\/newline-padded provider_event_id/);
  assert.match(pgTap, /trimmed provider_event_id/);
  assert.match(pgTap, /padded twin of an existing trimmed provider_event_id/);
  assert.match(pgTap, /whitespace-only provider_event_id/);
  assert.match(pgTap, /direct update rejects padded provider_event_id/);
  assert.match(pgTap, /direct update accepts trimmed provider_event_id/);
});
