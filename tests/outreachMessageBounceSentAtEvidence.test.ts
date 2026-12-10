import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachMessageBounceSentAtEvidence } from "../services/domain/outreachMessageBounceSentAtEvidence";

const migrationPath =
  "supabase/migrations/20261210180000_outreach_message_bounce_sent_at_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_message_bounce_sent_at_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachMessageBounceSentAtEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);

test("validateOutreachMessageBounceSentAtEvidence rejects bounce/complaint without sent_at", () => {
  assert.equal(
    validateOutreachMessageBounceSentAtEvidence({
      status: "bounced",
      sentAt: null,
    }),
    "missing_sent_at"
  );
  assert.equal(
    validateOutreachMessageBounceSentAtEvidence({
      status: "bounced",
      sentAt: "   ",
    }),
    "missing_sent_at"
  );
  assert.equal(
    validateOutreachMessageBounceSentAtEvidence({
      status: "complained",
      sentAt: "",
    }),
    "missing_sent_at"
  );
  assert.equal(
    validateOutreachMessageBounceSentAtEvidence({
      status: "complained",
    }),
    "missing_sent_at"
  );
});

test("validateOutreachMessageBounceSentAtEvidence accepts draft/sent/suppressed and stamped bounce", () => {
  assert.equal(
    validateOutreachMessageBounceSentAtEvidence({
      status: "draft",
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceSentAtEvidence({
      status: "approved",
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceSentAtEvidence({
      status: "sending",
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceSentAtEvidence({
      status: "sent",
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceSentAtEvidence({
      status: "delivered",
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceSentAtEvidence({
      status: "failed",
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceSentAtEvidence({
      status: "send_unknown",
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceSentAtEvidence({
      status: "suppressed",
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceSentAtEvidence({
      status: "cancelled",
      sentAt: null,
    }),
    null
  );
  assert.equal(validateOutreachMessageBounceSentAtEvidence({}), null);
  assert.equal(
    validateOutreachMessageBounceSentAtEvidence({
      status: "bounced",
      sentAt: "2026-12-10T18:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateOutreachMessageBounceSentAtEvidence({
      status: "complained",
      sentAt: new Date("2026-12-10T18:00:00.000Z"),
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT bounce sent_at guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_message_bounce_sent_at_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_messages[\s\S]*enforce_outreach_message_bounce_sent_at_evidence/
  );
  assert.match(
    migration,
    /Outreach message send time is required for bounce or complaint status/
  );
  assert.match(migration, /new\.status in \('bounced', 'complained'\)/);
  assert.match(migration, /new\.sent_at is null/);
  // No table-level NOT NULL / status-implies-timestamp CHECK — tip stays
  // INSERT-only and preserves draft/failure/cancelled/suppressed rows.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+sent_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}status\s+in\s*\(\s*'bounced'[\s\S]{0,120}sent_at\s+is\s+not\s+null/i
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
    /revoke all on function private\.enforce_outreach_message_bounce_sent_at_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_sent_at/);
  // Column stays nullable; draft writers INSERT without send time.
  assert.match(outreachMigration, /sent_at timestamptz,/);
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
    /Outreach message send time is required for bounce or complaint status/
  );
  assert.match(pgTap, /0, 'bounced'/);
  assert.match(pgTap, /0, 'complained'/);
  assert.match(pgTap, /0, 'suppressed'/);
  assert.match(pgTap, /0, 'cancelled'/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  // Soft contested merge: fail fixtures stamp provider_message_id,
  // approved_at, last_event_at, and last_error so #1682 / #1351 / #1341 /
  // #1342 / #1666 cannot shadow this tip's exact error message; suppressed
  // leave-alone stamps provider_message_id plus sibling event fields for
  // #1681 / #1355 / #1680 / #1341 / #1342 / #1666; cancelled leave-alone
  // stamps last_error for #1357 / #1678.
  assert.match(
    pgTap,
    /stamp provider_message_id,[\s\S]*approved_at,[\s\S]*last_event_at,[\s\S]*last_error/
  );
  assert.match(
    pgTap,
    /suppressed leave-alone[\s\S]*provider_message_id, sent_at, approved_at, last_error, last_event_at/
  );
  assert.match(pgTap, /cancelled[\s\S]*last_error/);
});
