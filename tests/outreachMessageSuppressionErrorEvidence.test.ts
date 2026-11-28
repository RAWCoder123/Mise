import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachMessageSuppressionErrorEvidence } from "../services/domain/outreachMessageSuppressionErrorEvidence";

const migrationPath =
  "supabase/migrations/20261128330000_outreach_message_suppression_error_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_message_suppression_error_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachMessageSuppressionErrorEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);

test("validateOutreachMessageSuppressionErrorEvidence rejects bounce/complaint/suppression without last_error", () => {
  assert.equal(
    validateOutreachMessageSuppressionErrorEvidence({
      status: "bounced",
      lastError: null,
    }),
    "missing_last_error"
  );
  assert.equal(
    validateOutreachMessageSuppressionErrorEvidence({
      status: "bounced",
      lastError: "   ",
    }),
    "missing_last_error"
  );
  assert.equal(
    validateOutreachMessageSuppressionErrorEvidence({
      status: "complained",
      lastError: "",
    }),
    "missing_last_error"
  );
  assert.equal(
    validateOutreachMessageSuppressionErrorEvidence({
      status: "suppressed",
    }),
    "missing_last_error"
  );
});

test("validateOutreachMessageSuppressionErrorEvidence accepts draft/delivered/failed and stamped suppressions", () => {
  assert.equal(
    validateOutreachMessageSuppressionErrorEvidence({
      status: "draft",
      lastError: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressionErrorEvidence({
      status: "delivered",
      lastError: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressionErrorEvidence({
      status: "failed",
      lastError: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressionErrorEvidence({
      status: "send_unknown",
      lastError: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressionErrorEvidence({
      status: "cancelled",
      lastError: null,
    }),
    null
  );
  assert.equal(validateOutreachMessageSuppressionErrorEvidence({}), null);
  assert.equal(
    validateOutreachMessageSuppressionErrorEvidence({
      status: "bounced",
      lastError: "hard_bounce",
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressionErrorEvidence({
      status: "complained",
      lastError: "spam_complaint",
    }),
    null
  );
  assert.equal(
    validateOutreachMessageSuppressionErrorEvidence({
      status: "suppressed",
      lastError: "provider_suppression",
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT suppression-error guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_message_suppression_error_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_messages[\s\S]*enforce_outreach_message_suppression_error_evidence/
  );
  assert.match(migration, /Outreach message suppression evidence is required/);
  assert.match(
    migration,
    /new\.status in \('bounced', 'complained', 'suppressed'\)/
  );
  assert.match(
    migration,
    /nullif\(btrim\(new\.last_error\), ''\) is null/
  );
  // No table-level NOT NULL / status-implies-error CHECK — tip stays
  // INSERT-only and preserves draft/delivered/cancelled rows.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+last_error\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}status\s+in\s*\(\s*'bounced'[\s\S]{0,120}last_error\s+is\s+not\s+null/i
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
    /revoke all on function private\.enforce_outreach_message_suppression_error_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_last_error/);
  // Column stays nullable; draft writers INSERT without suppression evidence.
  assert.match(outreachMigration, /last_error text,/);
  assert.match(
    outreachMigration,
    /status in \('draft', 'approved', 'sending', 'sent', 'delivered', 'failed', 'send_unknown'/
  );
});

test("pgTAP plan equals assertion call sites and covers null suppression insert plus UPDATE escape", () => {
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
  assert.equal(planned, 11);
  assert.match(pgTap, /Outreach message suppression evidence is required/);
  assert.match(pgTap, /0, 'bounced'/);
  assert.match(pgTap, /0, 'complained'/);
  assert.match(pgTap, /0, 'suppressed'/);
  assert.match(pgTap, /set status = 'bounced'/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
});
