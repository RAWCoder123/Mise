import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachMessageSuppressedApprovedAtEvidence } from "../services/domain/outreachMessageSuppressedApprovedAtEvidence";

const migrationPath =
  "supabase/migrations/20261210120000_outreach_message_suppressed_approved_at_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_message_suppressed_approved_at_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachMessageSuppressedApprovedAtEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);

test("validateOutreachMessageSuppressedApprovedAtEvidence rejects suppressed without approved_at", () => {
  assert.equal(
    validateOutreachMessageSuppressedApprovedAtEvidence({
      status: "suppressed",
      approvedAt: null,
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachMessageSuppressedApprovedAtEvidence({
      status: "suppressed",
      approvedAt: "   ",
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachMessageSuppressedApprovedAtEvidence({
      status: "suppressed",
      approvedAt: "",
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachMessageSuppressedApprovedAtEvidence({
      status: "suppressed",
    }),
    "missing_approved_at"
  );
});

test("validateOutreachMessageSuppressedApprovedAtEvidence accepts draft/bounce/cancelled and stamped suppressed", () => {
  assert.equal(
    validateOutreachMessageSuppressedApprovedAtEvidence({
      status: "draft",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedApprovedAtEvidence({
      status: "approved",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedApprovedAtEvidence({
      status: "sending",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedApprovedAtEvidence({
      status: "sent",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedApprovedAtEvidence({
      status: "delivered",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedApprovedAtEvidence({
      status: "failed",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedApprovedAtEvidence({
      status: "send_unknown",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedApprovedAtEvidence({
      status: "bounced",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedApprovedAtEvidence({
      status: "complained",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedApprovedAtEvidence({
      status: "cancelled",
      approvedAt: null,
    }),
    null
  );
  assert.equal(validateOutreachMessageSuppressedApprovedAtEvidence({}), null);
  assert.equal(
    validateOutreachMessageSuppressedApprovedAtEvidence({
      status: "suppressed",
      approvedAt: "2026-11-29T11:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressedApprovedAtEvidence({
      status: "suppressed",
      approvedAt: new Date("2026-11-29T11:00:00.000Z"),
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT suppressed approved_at guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_message_suppressed_approved_at_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_messages[\s\S]*enforce_outreach_message_suppressed_approved_at_evidence/
  );
  assert.match(
    migration,
    /Outreach message approval time is required for suppressed status/
  );
  assert.match(migration, /new\.status = 'suppressed'/);
  assert.match(migration, /new\.approved_at is null/);
  // No table-level NOT NULL / status-implies-approval CHECK — tip stays
  // INSERT-only and preserves draft/failure/cancelled/bounce/complaint rows.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+approved_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}status\s*=\s*'suppressed'[\s\S]{0,120}approved_at\s+is\s+not\s+null/i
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
    /revoke all on function private\.enforce_outreach_message_suppressed_approved_at_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_approved_at/);
  // Column stays nullable; draft writers INSERT without approval time.
  assert.match(outreachMigration, /approved_at timestamptz,/);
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
    /Outreach message approval time is required for suppressed status/
  );
  assert.match(pgTap, /0, 'suppressed'/);
  assert.match(pgTap, /0, 'bounced'/);
  assert.match(pgTap, /0, 'complained'/);
  assert.match(pgTap, /0, 'cancelled'/);
  assert.match(pgTap, /0, 'failed'/);
  assert.match(pgTap, /0, 'send_unknown'/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  // Soft contested merge: fail fixtures stamp sent_at, last_event_at,
  // last_error, and provider_message_id so #1355 / #1341 / #1342 / #1354
  // cannot shadow this tip's exact error message; failed leave-alone also
  // stamps last_error and last_event_at for #1326 / #1661 / #1341 / #1666.
  assert.match(
    pgTap,
    /stamp sent_at[\s\S]*last_event_at[\s\S]*last_error[\s\S]*provider_message_id/
  );
  assert.match(
    pgTap,
    /failed leave-alone[\s\S]*last_error, last_event_at/
  );
});
