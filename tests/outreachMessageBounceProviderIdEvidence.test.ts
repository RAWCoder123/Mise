import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachMessageBounceProviderIdEvidence } from "../services/domain/outreachMessageBounceProviderIdEvidence";

const migrationPath =
  "supabase/migrations/20261210140000_outreach_message_bounce_provider_id_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_message_bounce_provider_id_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachMessageBounceProviderIdEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);

test("validateOutreachMessageBounceProviderIdEvidence rejects bounce/complaint without provider_message_id", () => {
  assert.equal(
    validateOutreachMessageBounceProviderIdEvidence({
      status: "bounced",
      providerMessageId: null,
    }),
    "missing_provider_message_id"
  );
  assert.equal(
    validateOutreachMessageBounceProviderIdEvidence({
      status: "bounced",
      providerMessageId: "   ",
    }),
    "missing_provider_message_id"
  );
  assert.equal(
    validateOutreachMessageBounceProviderIdEvidence({
      status: "complained",
      providerMessageId: "",
    }),
    "missing_provider_message_id"
  );
  assert.equal(
    validateOutreachMessageBounceProviderIdEvidence({
      status: "complained",
    }),
    "missing_provider_message_id"
  );
});

test("validateOutreachMessageBounceProviderIdEvidence accepts draft/sent/suppressed and stamped bounce", () => {
  assert.equal(
    validateOutreachMessageBounceProviderIdEvidence({
      status: "draft",
      providerMessageId: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceProviderIdEvidence({
      status: "approved",
      providerMessageId: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceProviderIdEvidence({
      status: "sending",
      providerMessageId: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceProviderIdEvidence({
      status: "sent",
      providerMessageId: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceProviderIdEvidence({
      status: "delivered",
      providerMessageId: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceProviderIdEvidence({
      status: "failed",
      providerMessageId: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceProviderIdEvidence({
      status: "send_unknown",
      providerMessageId: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceProviderIdEvidence({
      status: "suppressed",
      providerMessageId: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceProviderIdEvidence({
      status: "cancelled",
      providerMessageId: null,
    }),
    null
  );
  assert.equal(validateOutreachMessageBounceProviderIdEvidence({}), null);
  assert.equal(
    validateOutreachMessageBounceProviderIdEvidence({
      status: "bounced",
      providerMessageId: "provider-message-abc",
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceProviderIdEvidence({
      status: "complained",
      providerMessageId: "provider-message-def",
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT bounce provider_message_id guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_message_bounce_provider_id_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_messages[\s\S]*enforce_outreach_message_bounce_provider_id_evidence/
  );
  assert.match(
    migration,
    /Outreach message provider message id is required for bounce or complaint status/
  );
  assert.match(migration, /new\.status in \('bounced', 'complained'\)/);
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
    /add\s+constraint\s+\w*[\s\S]{0,200}status\s+in\s*\(\s*'bounced'[\s\S]{0,120}provider_message_id\s+is\s+not\s+null/i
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
    /revoke all on function private\.enforce_outreach_message_bounce_provider_id_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_provider_message_id/);
  // Column stays nullable; draft writers INSERT without provider identity.
  assert.match(outreachMigration, /provider_message_id text unique,/);
  assert.match(
    outreachMigration,
    /status in \('draft', 'approved', 'sending', 'sent', 'delivered', 'failed', 'send_unknown'/
  );
});

test("pgTAP plan equals assertion call sites and covers null bounce insert plus UPDATE escape", () => {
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
    /Outreach message provider message id is required for bounce or complaint status/
  );
  assert.match(pgTap, /0, 'bounced'/);
  assert.match(pgTap, /0, 'complained'/);
  assert.match(pgTap, /0, 'suppressed'/);
  assert.match(pgTap, /0, 'cancelled'/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  // Soft contested merge: fail fixtures stamp sent_at, approved_at,
  // last_event_at, and last_error so #1350 / #1351 / #1341 / #1342 / #1666
  // cannot shadow this tip's exact error message; suppressed leave-alone
  // stamps provider_message_id plus sibling event fields for #1681 / #1355 /
  // #1680 / #1341 / #1342 / #1666; cancelled leave-alone stamps last_error
  // for #1357 / #1678.
  assert.match(
    pgTap,
    /stamp sent_at,[\s\S]*approved_at,[\s\S]*last_event_at,[\s\S]*last_error/
  );
  assert.match(
    pgTap,
    /suppressed leave-alone[\s\S]*provider_message_id, sent_at, approved_at, last_error, last_event_at/
  );
  assert.match(pgTap, /cancelled[\s\S]*last_error/);
});
