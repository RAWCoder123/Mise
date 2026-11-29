import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachMessageBounceApprovedAtEvidence } from "../services/domain/outreachMessageBounceApprovedAtEvidence";

const migrationPath =
  "supabase/migrations/20261129070000_outreach_message_bounce_approved_at_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_message_bounce_approved_at_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachMessageBounceApprovedAtEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);

test("validateOutreachMessageBounceApprovedAtEvidence rejects bounce/complaint without approved_at", () => {
  assert.equal(
    validateOutreachMessageBounceApprovedAtEvidence({
      status: "bounced",
      approvedAt: null,
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachMessageBounceApprovedAtEvidence({
      status: "bounced",
      approvedAt: "   ",
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachMessageBounceApprovedAtEvidence({
      status: "complained",
      approvedAt: "",
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachMessageBounceApprovedAtEvidence({
      status: "complained",
    }),
    "missing_approved_at"
  );
});

test("validateOutreachMessageBounceApprovedAtEvidence accepts draft/sent/suppressed and stamped bounce", () => {
  assert.equal(
    validateOutreachMessageBounceApprovedAtEvidence({
      status: "draft",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceApprovedAtEvidence({
      status: "sent",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceApprovedAtEvidence({
      status: "delivered",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceApprovedAtEvidence({
      status: "sending",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceApprovedAtEvidence({
      status: "failed",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceApprovedAtEvidence({
      status: "suppressed",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceApprovedAtEvidence({
      status: "cancelled",
      approvedAt: null,
    }),
    null
  );
  assert.equal(validateOutreachMessageBounceApprovedAtEvidence({}), null);
  assert.equal(
    validateOutreachMessageBounceApprovedAtEvidence({
      status: "bounced",
      approvedAt: "2026-11-29T06:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceApprovedAtEvidence({
      status: "complained",
      approvedAt: new Date("2026-11-29T06:00:00.000Z"),
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT bounce approved_at guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_message_bounce_approved_at_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_messages[\s\S]*enforce_outreach_message_bounce_approved_at_evidence/
  );
  assert.match(
    migration,
    /Outreach message approval time is required for bounce or complaint status/
  );
  assert.match(migration, /new\.status in \('bounced', 'complained'\)/);
  assert.match(migration, /new\.approved_at is null/);
  // No table-level NOT NULL / status-implies-approval CHECK — tip stays
  // INSERT-only and preserves draft/failure/cancelled/suppressed rows.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+approved_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}status\s+in\s*\(\s*'bounced'[\s\S]{0,120}approved_at\s+is\s+not\s+null/i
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
    /revoke all on function private\.enforce_outreach_message_bounce_approved_at_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_approved_at/);
  // Column stays nullable; draft writers INSERT without approval time.
  assert.match(outreachMigration, /approved_at timestamptz,/);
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
    /Outreach message approval time is required for bounce or complaint status/
  );
  assert.match(pgTap, /0, 'bounced'/);
  assert.match(pgTap, /0, 'complained'/);
  assert.match(pgTap, /0, 'suppressed'/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  // Soft contested merge: fail fixtures stamp sent_at, last_event_at, and
  // last_error so #1350 / #1341 / #1342 cannot shadow this tip's exact error.
  assert.match(
    pgTap,
    /stamp sent_at, last_event_at,[\s\S]*last_error[\s\S]*sent_at/
  );
});
