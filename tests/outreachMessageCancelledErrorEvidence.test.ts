import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachMessageCancelledErrorEvidence } from "../services/domain/outreachMessageCancelledErrorEvidence";

const migrationPath =
  "supabase/migrations/20261210100000_outreach_message_cancelled_error_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_message_cancelled_error_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachMessageCancelledErrorEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);

test("validateOutreachMessageCancelledErrorEvidence rejects cancelled without last_error", () => {
  assert.equal(
    validateOutreachMessageCancelledErrorEvidence({
      status: "cancelled",
      lastError: null,
    }),
    "missing_last_error"
  );
  assert.equal(
    validateOutreachMessageCancelledErrorEvidence({
      status: "cancelled",
      lastError: "   ",
    }),
    "missing_last_error"
  );
  assert.equal(
    validateOutreachMessageCancelledErrorEvidence({
      status: "cancelled",
      lastError: "",
    }),
    "missing_last_error"
  );
  assert.equal(
    validateOutreachMessageCancelledErrorEvidence({
      status: "cancelled",
    }),
    "missing_last_error"
  );
});

test("validateOutreachMessageCancelledErrorEvidence accepts draft/failed/suppressed and stamped cancellations", () => {
  assert.equal(
    validateOutreachMessageCancelledErrorEvidence({
      status: "draft",
      lastError: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageCancelledErrorEvidence({
      status: "failed",
      lastError: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageCancelledErrorEvidence({
      status: "send_unknown",
      lastError: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageCancelledErrorEvidence({
      status: "suppressed",
      lastError: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageCancelledErrorEvidence({
      status: "bounced",
      lastError: null,
    }),
    null
  );
  assert.equal(validateOutreachMessageCancelledErrorEvidence({}), null);
  assert.equal(
    validateOutreachMessageCancelledErrorEvidence({
      status: "cancelled",
      lastError: "recipient_unsubscribed",
    }),
    null
  );
  assert.equal(
    validateOutreachMessageCancelledErrorEvidence({
      status: "cancelled",
      lastError: "reply_received",
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT cancellation-evidence guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_message_cancelled_error_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_messages[\s\S]*enforce_outreach_message_cancelled_error_evidence/
  );
  assert.match(
    migration,
    /Outreach message cancellation evidence is required/
  );
  assert.match(migration, /new\.status = 'cancelled'/);
  assert.match(
    migration,
    /nullif\(btrim\(new\.last_error\), ''\) is null/
  );
  // No table-level NOT NULL / status-implies-error CHECK — tip stays
  // INSERT-only and preserves draft/sent/failed rows.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+last_error\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}status\s*=\s*'cancelled'[\s\S]{0,120}last_error\s+is\s+not\s+null/i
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
    /revoke all on function private\.enforce_outreach_message_cancelled_error_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_last_error/);
  // Column stays nullable; draft writers INSERT without cancellation evidence.
  assert.match(outreachMigration, /last_error text,/);
  assert.match(
    outreachMigration,
    /status in \('draft', 'approved', 'sending', 'sent', 'delivered', 'failed', 'send_unknown'/
  );
});

test("pgTAP proves exact cancellation evidence errors, leave-alones, UPDATE escapes, and soft-seq stamps", () => {
  assert.match(pgTap, /select plan\(9\);/);
  assert.equal(
    (pgTap.match(/^select (is|isnt|ok|matches|has_function)\(/gm) || []).length,
    9
  );
  assert.match(
    pgTap,
    /Outreach message cancellation evidence is required/
  );
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /status = 'cancelled'/);
  assert.match(pgTap, /INSERT-only tip/);
  // Soft-seq: sent leave-alone stamps sibling tip evidence.
  assert.match(
    pgTap,
    /provider_message_id, sent_at, approved_at[\s\S]*0, 'sent'/
  );
  // Soft-seq: failed leave-alone stamps failure + webhook-terminal evidence.
  assert.match(
    pgTap,
    /last_error, last_event_at[\s\S]*0, 'failed'/
  );
});
