import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachMessageLastEventAtEvidence } from "../services/domain/outreachMessageLastEventAtEvidence";

const migrationPath =
  "supabase/migrations/20261210530000_outreach_message_last_event_at_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_message_last_event_at_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachMessageLastEventAtEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);

test("validateOutreachMessageLastEventAtEvidence rejects webhook terminals without last_event_at", () => {
  assert.equal(
    validateOutreachMessageLastEventAtEvidence({
      status: "delivered",
      lastEventAt: null,
    }),
    "missing_last_event_at"
  );
  assert.equal(
    validateOutreachMessageLastEventAtEvidence({
      status: "bounced",
      lastEventAt: "   ",
    }),
    "missing_last_event_at"
  );
  assert.equal(
    validateOutreachMessageLastEventAtEvidence({
      status: "complained",
      lastEventAt: "",
    }),
    "missing_last_event_at"
  );
  assert.equal(
    validateOutreachMessageLastEventAtEvidence({
      status: "failed",
    }),
    "missing_last_event_at"
  );
  assert.equal(
    validateOutreachMessageLastEventAtEvidence({
      status: "suppressed",
      lastEventAt: null,
    }),
    "missing_last_event_at"
  );
});

test("validateOutreachMessageLastEventAtEvidence accepts non-terminal and stamped terminals", () => {
  assert.equal(
    validateOutreachMessageLastEventAtEvidence({
      status: "draft",
      lastEventAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageLastEventAtEvidence({
      status: "sent",
      lastEventAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageLastEventAtEvidence({
      status: "send_unknown",
      lastEventAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageLastEventAtEvidence({
      status: "cancelled",
      lastEventAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageLastEventAtEvidence({
      status: "approved",
      lastEventAt: null,
    }),
    null
  );
  assert.equal(validateOutreachMessageLastEventAtEvidence({}), null);
  assert.equal(
    validateOutreachMessageLastEventAtEvidence({
      status: "delivered",
      lastEventAt: "2026-12-09T22:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateOutreachMessageLastEventAtEvidence({
      status: "bounced",
      lastEventAt: new Date("2026-12-09T22:05:00.000Z"),
    }),
    null
  );
  assert.equal(
    validateOutreachMessageLastEventAtEvidence({
      status: "failed",
      lastEventAt: "2026-12-09T22:10:00.000Z",
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT last_event_at guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_message_last_event_at_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_messages[\s\S]*enforce_outreach_message_last_event_at_evidence/
  );
  assert.match(
    migration,
    /Outreach message provider event time is required/
  );
  assert.match(
    migration,
    /new\.status in \('delivered', 'bounced', 'complained', 'failed', 'suppressed'\)/
  );
  assert.match(migration, /new\.last_event_at is null/);
  // No table-level NOT NULL / status-implies-timestamp CHECK — tip stays
  // INSERT-only and preserves draft / sent / cancelled rows.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+last_event_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}status\s+in\s*\(\s*'delivered'[\s\S]{0,160}last_event_at\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_claim_outreach/i
  );
  assert.doesNotMatch(
    migration,
    /from\("outreach_messages"\)[\s\S]{0,80}\.insert/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_outreach_message_last_event_at_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_last_event_at/);
  // Column stays nullable; draft / sent writers INSERT without event time.
  assert.match(outreachMigration, /last_event_at timestamptz,/);
  assert.match(
    outreachMigration,
    /status in \('draft', 'approved', 'sending', 'sent', 'delivered', 'failed', 'send_unknown', 'bounced', 'complained', 'suppressed', 'cancelled'\)/
  );
});

test("pgTAP plan equals assertion call sites and covers null event insert plus UPDATE escape", () => {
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
  assert.match(pgTap, /Outreach message provider event time is required/);
  assert.match(pgTap, /delivered status without last_event_at/);
  assert.match(pgTap, /bounced status without last_event_at/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  // Soft-seq stamps for coexistence with tip #1773–#1777 / #1806 / #1807 and
  // alone-OK #1663 / #1665.
  assert.match(pgTap, /approved_at/);
  assert.match(pgTap, /sent_at/);
  assert.match(pgTap, /last_error/);
  assert.match(pgTap, /provider_message_id/);
});
