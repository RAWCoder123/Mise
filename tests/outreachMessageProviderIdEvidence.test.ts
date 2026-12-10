import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachMessageProviderIdEvidence } from "../services/domain/outreachMessageProviderIdEvidence";

const migrationPath =
  "supabase/migrations/20261210150000_outreach_message_provider_id_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_message_provider_id_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachMessageProviderIdEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);

test("validateOutreachMessageProviderIdEvidence rejects sent/delivered without provider_message_id", () => {
  assert.equal(
    validateOutreachMessageProviderIdEvidence({
      status: "sent",
      providerMessageId: null,
    }),
    "missing_provider_message_id"
  );
  assert.equal(
    validateOutreachMessageProviderIdEvidence({
      status: "sent",
      providerMessageId: "   ",
    }),
    "missing_provider_message_id"
  );
  assert.equal(
    validateOutreachMessageProviderIdEvidence({
      status: "delivered",
      providerMessageId: "",
    }),
    "missing_provider_message_id"
  );
  assert.equal(
    validateOutreachMessageProviderIdEvidence({
      status: "delivered",
    }),
    "missing_provider_message_id"
  );
});

test("validateOutreachMessageProviderIdEvidence accepts draft/failed/bounce and stamped sent", () => {
  assert.equal(
    validateOutreachMessageProviderIdEvidence({
      status: "draft",
      providerMessageId: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageProviderIdEvidence({
      status: "approved",
      providerMessageId: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageProviderIdEvidence({
      status: "sending",
      providerMessageId: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageProviderIdEvidence({
      status: "failed",
      providerMessageId: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageProviderIdEvidence({
      status: "send_unknown",
      providerMessageId: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageProviderIdEvidence({
      status: "bounced",
      providerMessageId: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageProviderIdEvidence({
      status: "complained",
      providerMessageId: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageProviderIdEvidence({
      status: "suppressed",
      providerMessageId: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageProviderIdEvidence({
      status: "cancelled",
      providerMessageId: null,
    }),
    null
  );
  assert.equal(validateOutreachMessageProviderIdEvidence({}), null);
  assert.equal(
    validateOutreachMessageProviderIdEvidence({
      status: "sent",
      providerMessageId: "provider-message-abc",
    }),
    null
  );
  assert.equal(
    validateOutreachMessageProviderIdEvidence({
      status: "delivered",
      providerMessageId: "provider-message-def",
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT provider_message_id guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_message_provider_id_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_messages[\s\S]*enforce_outreach_message_provider_id_evidence/
  );
  assert.match(
    migration,
    /Outreach message provider message id is required for sent or delivered status/
  );
  assert.match(migration, /new\.status in \('sent', 'delivered'\)/);
  assert.match(
    migration,
    /nullif\(btrim\(new\.provider_message_id\), ''\) is null/
  );
  // No table-level NOT NULL / status-implies-provider-id CHECK — tip stays
  // INSERT-only and preserves draft/failure/cancelled/suppression rows.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+provider_message_id\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}status\s+in\s*\(\s*'sent'[\s\S]{0,120}provider_message_id\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_/i
  );
  assert.doesNotMatch(
    migration,
    /from\("outreach_messages"\)[\s\S]{0,80}\.(insert|update)/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_outreach_message_provider_id_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_provider_message_id/);
  // Column stays nullable; draft writers INSERT without provider identity.
  assert.match(outreachMigration, /provider_message_id text unique,/);
  assert.match(
    outreachMigration,
    /status in \('draft', 'approved', 'sending', 'sent', 'delivered', 'failed', 'send_unknown'/
  );
});

test("pgTAP plan equals assertion call sites and covers null sent insert plus UPDATE escape", () => {
  const planMatch = /select plan\((\d+)\);/.exec(pgTap);
  assert.ok(planMatch);
  const planned = Number(planMatch![1]);
  const assertionSites = [
    ...pgTap.matchAll(/^select (is|isnt|ok|matches|has_function)\(/gm),
  ].length;
  assert.equal(
    planned,
    assertionSites,
    "plan must be derived from assertion call sites, never from a passing run"
  );
  assert.equal(planned, 12);
  assert.match(
    pgTap,
    /Outreach message provider message id is required for sent or delivered status/
  );
  assert.match(pgTap, /0, 'sent'/);
  assert.match(pgTap, /0, 'delivered'/);
  assert.match(pgTap, /0, 'failed'/);
  assert.match(pgTap, /0, 'send_unknown'/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  // Soft contested merge: fail fixtures stamp sent_at, approved_at, and
  // last_event_at so #1328 / #1663 / #1337 / #1665 / #1341 / #1666 cannot
  // shadow this tip's exact error; failed leave-alone stamps last_error and
  // last_event_at for #1326 / #1661 / #1341 / #1666.
  assert.match(
    pgTap,
    /stamp sent_at, approved_at,[\s\S]*last_event_at[\s\S]*sent_at/
  );
  assert.match(
    pgTap,
    /last_error and last_event_at on failed leave-alone/
  );
});
