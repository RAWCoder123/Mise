import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachCampaignPausedApprovedAtEvidence } from "../services/domain/outreachCampaignPausedApprovedAtEvidence";

const migrationPath =
  "supabase/migrations/20261129050000_outreach_campaign_paused_approved_at_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_campaign_paused_approved_at_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachCampaignPausedApprovedAtEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);

test("validateOutreachCampaignPausedApprovedAtEvidence rejects paused without approved_at", () => {
  assert.equal(
    validateOutreachCampaignPausedApprovedAtEvidence({
      status: "paused",
      approvedAt: null,
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachCampaignPausedApprovedAtEvidence({
      status: "paused",
      approvedAt: "   ",
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachCampaignPausedApprovedAtEvidence({
      status: "paused",
      approvedAt: "",
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachCampaignPausedApprovedAtEvidence({
      status: "paused",
    }),
    "missing_approved_at"
  );
});

test("validateOutreachCampaignPausedApprovedAtEvidence accepts draft/active/completed and stamped paused", () => {
  assert.equal(
    validateOutreachCampaignPausedApprovedAtEvidence({
      status: "draft",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachCampaignPausedApprovedAtEvidence({
      status: "active",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachCampaignPausedApprovedAtEvidence({
      status: "completed",
      approvedAt: null,
    }),
    null
  );
  assert.equal(validateOutreachCampaignPausedApprovedAtEvidence({}), null);
  assert.equal(
    validateOutreachCampaignPausedApprovedAtEvidence({
      status: "paused",
      approvedAt: "2026-11-29T04:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateOutreachCampaignPausedApprovedAtEvidence({
      status: "paused",
      approvedAt: new Date("2026-11-29T04:00:00.000Z"),
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT paused approved_at guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_campaign_paused_approved_at_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_campaigns[\s\S]*enforce_outreach_campaign_paused_approved_at_evidence/
  );
  assert.match(
    migration,
    /Outreach campaign approval time is required for paused status/
  );
  assert.match(migration, /new\.status = 'paused'/);
  assert.match(migration, /new\.approved_at is null/);
  // No table-level NOT NULL / status-implies-approval CHECK — tip stays
  // INSERT-only and preserves draft/active/completed rows and UPDATE escapes.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+approved_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}status\s*=\s*'paused'[\s\S]{0,120}approved_at\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_/i
  );
  assert.doesNotMatch(
    migration,
    /from\("outreach_campaigns"\)[\s\S]{0,80}\.(insert|update)/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_outreach_campaign_paused_approved_at_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_approved_at/);
  // Column stays nullable; create writers INSERT draft without approval time.
  assert.match(outreachMigration, /approved_at timestamptz,/);
  assert.match(
    outreachMigration,
    /constraint outreach_campaign_activation_approved check \(status <> 'active' or approved_at is not null\)/
  );
  assert.match(
    outreachMigration,
    /status text not null default 'draft' check \(status in \('draft', 'active', 'paused', 'completed'\)\)/
  );
});

test("pgTAP plan equals assertion call sites and covers null paused insert plus UPDATE escape", () => {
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
  assert.match(
    pgTap,
    /Outreach campaign approval time is required for paused status/
  );
  assert.match(pgTap, /paused status without approved_at/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  // Soft contested merge: fail fixtures stamp activated_at so #1343 cannot
  // shadow this tip's exact error message.
  assert.match(
    pgTap,
    /stamp activated_at on fail fixtures[\s\S]*activated_at/
  );
});
