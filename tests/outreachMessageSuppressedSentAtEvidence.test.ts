import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachMessageSuppressedSentAtEvidence } from "../services/domain/outreachMessageSuppressedSentAtEvidence";

const migrationPath =
  "supabase/migrations/20261129110000_outreach_message_suppressed_sent_at_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_message_suppressed_sent_at_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachMessageSuppressedSentAtEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);

test("validateOutreachMessageSuppressedSentAtEvidence rejects suppressed without sent_at", () => {
  assert.equal(
    validateOutreachMessageSuppressedSentAtEvidence({
      status: "suppressed",
      sentAt: null,
    }),
    "missing_sent_at"
  );
  assert.equal(
    validateOutreachMessageSuppressedSentAtEvidence({
      status: "suppressed",
      sentAt: "   ",
    }),
    "missing_sent_at"
  );
  assert.equal(
    validateOutreachMessageSuppressedSentAtEvidence({
      status: "suppressed",
      sentAt: "",
    }),
    "missing_sent_at"
  );
  assert.equal(
    validateOutreachMessageSuppressedSentAtEvidence({
      status: "suppressed",
    }),
    "missing_sent_at"
  );
});

test("validateOutreachMessageSuppressedSentAtEvidence accepts draft/bounce/cancelled and stamped suppressed", () => {
  assert.equal(
    validateOutreachMessageSuppressedSentAtEvidence({
      status: "draft",
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedSentAtEvidence({
      status: "approved",
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedSentAtEvidence({
      status: "sending",
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedSentAtEvidence({
      status: "sent",
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedSentAtEvidence({
      status: "delivered",
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedSentAtEvidence({
      status: "failed",
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedSentAtEvidence({
      status: "send_unknown",
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedSentAtEvidence({
      status: "bounced",
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedSentAtEvidence({
      status: "complained",
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedSentAtEvidence({
      status: "cancelled",
      sentAt: null,
    }),
    null
  );
  assert.equal(validateOutreachMessageSuppressedSentAtEvidence({}), null);
  assert.equal(
    validateOutreachMessageSuppressedSentAtEvidence({
      status: "suppressed",
      sentAt: "2026-11-29T10:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedSentAtEvidence({
      status: "suppressed",
      sentAt: new Date("2026-11-29T10:00:00.000Z"),
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT suppressed sent_at guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_message_suppressed_sent_at_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_messages[\s\S]*enforce_outreach_message_suppressed_sent_at_evidence/
  );
  assert.match(
    migration,
    /Outreach message send time is required for suppressed status/
  );
  assert.match(migration, /new\.status = 'suppressed'/);
  assert.match(migration, /new\.sent_at is null/);
  // No table-level NOT NULL / status-implies-timestamp CHECK — tip stays
  // INSERT-only and preserves draft/failure/cancelled/bounce/complaint rows.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+sent_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}status\s*=\s*'suppressed'[\s\S]{0,120}sent_at\s+is\s+not\s+null/i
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
    /revoke all on function private\.enforce_outreach_message_suppressed_sent_at_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_sent_at/);
  // Column stays nullable; draft writers INSERT without send time.
  assert.match(outreachMigration, /sent_at timestamptz,/);
  assert.match(
    outreachMigration,
    /status in \('draft', 'approved', 'sending', 'sent', 'delivered', 'failed', 'send_unknown'/
  );
});

test("pgTAP plan equals assertion call sites and covers null suppressed insert plus UPDATE escape", () => {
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
    /Outreach message send time is required for suppressed status/
  );
  assert.match(pgTap, /0, 'suppressed'/);
  assert.match(pgTap, /0, 'bounced'/);
  assert.match(pgTap, /0, 'complained'/);
  assert.match(pgTap, /0, 'cancelled'/);
  assert.match(pgTap, /0, 'failed'/);
  assert.match(pgTap, /0, 'send_unknown'/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  // Soft contested merge: fail fixtures stamp last_event_at, last_error, and
  // provider_message_id so #1341 / #1342 / #1354 cannot shadow this tip's
  // exact error message.
  assert.match(
    pgTap,
    /stamp last_event_at[\s\S]*last_error[\s\S]*provider_message_id/
  );
});
