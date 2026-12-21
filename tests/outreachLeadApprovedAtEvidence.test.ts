import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachLeadApprovedAtEvidence } from "../services/domain/outreachLeadApprovedAtEvidence";

const migrationPath =
  "supabase/migrations/20261210300000_outreach_lead_approved_at_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_lead_approved_at_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachLeadApprovedAtEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);

test("validateOutreachLeadApprovedAtEvidence rejects post-funnel statuses without approved_at", () => {
  assert.equal(
    validateOutreachLeadApprovedAtEvidence({
      status: "contacted",
      approvedAt: null,
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachLeadApprovedAtEvidence({
      status: "replied",
      approvedAt: "   ",
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachLeadApprovedAtEvidence({
      status: "interested",
      approvedAt: "",
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachLeadApprovedAtEvidence({
      status: "not_interested",
    }),
    "missing_approved_at"
  );
});

test("validateOutreachLeadApprovedAtEvidence accepts new/approved/bounce and stamped post-funnel statuses", () => {
  assert.equal(
    validateOutreachLeadApprovedAtEvidence({
      status: "new",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachLeadApprovedAtEvidence({
      status: "approved",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachLeadApprovedAtEvidence({
      status: "bounced",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachLeadApprovedAtEvidence({
      status: "unsubscribed",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachLeadApprovedAtEvidence({
      status: "invalid",
      approvedAt: null,
    }),
    null
  );
  assert.equal(validateOutreachLeadApprovedAtEvidence({}), null);
  assert.equal(
    validateOutreachLeadApprovedAtEvidence({
      status: "contacted",
      approvedAt: "2026-12-10T08:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateOutreachLeadApprovedAtEvidence({
      status: "replied",
      approvedAt: "2026-12-10T08:05:00.000Z",
    }),
    null
  );
  assert.equal(
    validateOutreachLeadApprovedAtEvidence({
      status: "interested",
      approvedAt: new Date("2026-12-10T08:10:00.000Z"),
    }),
    null
  );
  assert.equal(
    validateOutreachLeadApprovedAtEvidence({
      status: "not_interested",
      approvedAt: "2026-12-10T08:15:00.000Z",
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT approved_at guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_lead_approved_at_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_leads[\s\S]*enforce_outreach_lead_approved_at_evidence/
  );
  assert.match(migration, /Outreach lead approval time is required/);
  assert.match(
    migration,
    /new\.status in \('contacted', 'replied', 'interested', 'not_interested'\)/
  );
  assert.match(migration, /new\.approved_at is null/);
  // No table-level NOT NULL / status-implies-approval CHECK — tip stays
  // INSERT-only and preserves new / bounce / unsubscribe rows.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+approved_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}status\s+in\s*\(\s*'contacted'[\s\S]{0,120}approved_at\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_claim_outreach/i
  );
  assert.doesNotMatch(
    migration,
    /from\("outreach_leads"\)[\s\S]{0,80}\.insert/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_outreach_lead_approved_at_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_approved_at/);
  // Column stays nullable; lead writers INSERT new without approval time.
  assert.match(outreachMigration, /approved_at timestamptz,/);
  assert.match(
    outreachMigration,
    /create table if not exists public\.outreach_leads/
  );
  assert.match(
    outreachMigration,
    /'new', 'approved', 'contacted', 'replied', 'interested', 'not_interested'/
  );
  assert.match(
    outreachMigration,
    /constraint outreach_lead_approval_verified check \(status <> 'approved' or \(verified_at is not null and approved_at is not null\)\)/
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
  assert.match(pgTap, /Outreach lead approval time is required/);
  assert.match(pgTap, /contacted status without approved_at/);
  assert.match(pgTap, /replied status without approved_at/);
  assert.match(pgTap, /interested status without approved_at/);
  assert.match(pgTap, /not_interested status without approved_at/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  // Soft contested merge with tip #1784 / #1677 / #1348: fail fixtures stamp
  // verified_at so the verified_at tip does not shadow this tip's exact error.
  assert.match(pgTap, /status, verified_at/);
});
