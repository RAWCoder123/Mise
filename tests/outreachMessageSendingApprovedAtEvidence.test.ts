import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachMessageSendingApprovedAtEvidence } from "../services/domain/outreachMessageSendingApprovedAtEvidence";

const migrationPath =
  "supabase/migrations/20261209230000_outreach_message_sending_approved_at_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_message_sending_approved_at_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachMessageSendingApprovedAtEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);

test("validateOutreachMessageSendingApprovedAtEvidence rejects sending without approved_at", () => {
  assert.equal(
    validateOutreachMessageSendingApprovedAtEvidence({
      status: "sending",
      approvedAt: null,
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachMessageSendingApprovedAtEvidence({
      status: "sending",
      approvedAt: "   ",
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachMessageSendingApprovedAtEvidence({
      status: "sending",
      approvedAt: "",
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachMessageSendingApprovedAtEvidence({
      status: "sending",
    }),
    "missing_approved_at"
  );
});

test("validateOutreachMessageSendingApprovedAtEvidence accepts draft/failed/sent and stamped sending", () => {
  assert.equal(
    validateOutreachMessageSendingApprovedAtEvidence({
      status: "draft",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSendingApprovedAtEvidence({
      status: "failed",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSendingApprovedAtEvidence({
      status: "sent",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSendingApprovedAtEvidence({
      status: "delivered",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSendingApprovedAtEvidence({
      status: "approved",
      approvedAt: null,
    }),
    null
  );
  assert.equal(validateOutreachMessageSendingApprovedAtEvidence({}), null);
  assert.equal(
    validateOutreachMessageSendingApprovedAtEvidence({
      status: "sending",
      approvedAt: "2026-12-09T23:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSendingApprovedAtEvidence({
      status: "sending",
      approvedAt: new Date("2026-12-09T23:05:00.000Z"),
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT sending approved_at guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_message_sending_approved_at_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_messages[\s\S]*enforce_outreach_message_sending_approved_at_evidence/
  );
  assert.match(
    migration,
    /Outreach message sending approval time is required/
  );
  assert.match(migration, /new\.status = 'sending'/);
  assert.match(migration, /new\.approved_at is null/);
  // No table-level NOT NULL / status-implies-approval CHECK — tip stays
  // INSERT-only and preserves draft/failure rows.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+approved_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}status\s*=\s*'sending'[\s\S]{0,120}approved_at\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_claim_outreach/i
  );
  assert.doesNotMatch(
    migration,
    /from\("outreach_messages"\)[\s\S]{0,80}\.insert/i
  );
  // Does not expand into tip #1337 / ready #1665's sent/delivered boundary.
  assert.doesNotMatch(migration, /new\.status in \('sent', 'delivered'\)/);
  assert.match(
    migration,
    /revoke all on function private\.enforce_outreach_message_sending_approved_at_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_approved_at/);
  // Column stays nullable; draft writers INSERT without approval time.
  assert.match(outreachMigration, /approved_at timestamptz,/);
  assert.match(
    outreachMigration,
    /constraint outreach_message_approval_timestamp check \(status <> 'approved' or approved_at is not null\)/
  );
  assert.match(
    outreachMigration,
    /status in \('draft', 'approved', 'sending', 'sent', 'delivered', 'failed', 'send_unknown'/
  );
});

test("pgTAP plan equals assertion call sites and covers null approval insert plus UPDATE escape", () => {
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
  assert.equal(planned, 9);
  assert.match(pgTap, /Outreach message sending approval time is required/);
  assert.match(pgTap, /sending status without approved_at/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  // Soft-seq stamps for coexistence with ready #1661 / #1666.
  assert.match(pgTap, /last_error/);
  assert.match(pgTap, /last_event_at/);
});
