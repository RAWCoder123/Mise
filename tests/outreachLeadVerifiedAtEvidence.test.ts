import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachLeadVerifiedAtEvidence } from "../services/domain/outreachLeadVerifiedAtEvidence";

const migrationPath =
  "supabase/migrations/20261210090000_outreach_lead_verified_at_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_lead_verified_at_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachLeadVerifiedAtEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);

test("validateOutreachLeadVerifiedAtEvidence rejects post-funnel statuses without verified_at", () => {
  assert.equal(
    validateOutreachLeadVerifiedAtEvidence({
      status: "contacted",
      verifiedAt: null,
    }),
    "missing_verified_at"
  );
  assert.equal(
    validateOutreachLeadVerifiedAtEvidence({
      status: "replied",
      verifiedAt: "   ",
    }),
    "missing_verified_at"
  );
  assert.equal(
    validateOutreachLeadVerifiedAtEvidence({
      status: "interested",
      verifiedAt: "",
    }),
    "missing_verified_at"
  );
  assert.equal(
    validateOutreachLeadVerifiedAtEvidence({
      status: "not_interested",
    }),
    "missing_verified_at"
  );
});

test("validateOutreachLeadVerifiedAtEvidence accepts new/approved/bounce and stamped post-funnel statuses", () => {
  assert.equal(
    validateOutreachLeadVerifiedAtEvidence({
      status: "new",
      verifiedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachLeadVerifiedAtEvidence({
      status: "approved",
      verifiedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachLeadVerifiedAtEvidence({
      status: "bounced",
      verifiedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachLeadVerifiedAtEvidence({
      status: "unsubscribed",
      verifiedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachLeadVerifiedAtEvidence({
      status: "invalid",
      verifiedAt: null,
    }),
    null
  );
  assert.equal(validateOutreachLeadVerifiedAtEvidence({}), null);
  assert.equal(
    validateOutreachLeadVerifiedAtEvidence({
      status: "contacted",
      verifiedAt: "2026-12-10T09:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateOutreachLeadVerifiedAtEvidence({
      status: "replied",
      verifiedAt: "2026-12-10T09:05:00.000Z",
    }),
    null
  );
  assert.equal(
    validateOutreachLeadVerifiedAtEvidence({
      status: "interested",
      verifiedAt: new Date("2026-12-10T09:10:00.000Z"),
    }),
    null
  );
  assert.equal(
    validateOutreachLeadVerifiedAtEvidence({
      status: "not_interested",
      verifiedAt: "2026-12-10T09:15:00.000Z",
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT verified_at guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_lead_verified_at_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_leads[\s\S]*enforce_outreach_lead_verified_at_evidence/
  );
  assert.match(migration, /Outreach lead verification time is required/);
  assert.match(
    migration,
    /new\.status in \('contacted', 'replied', 'interested', 'not_interested'\)/
  );
  assert.match(migration, /new\.verified_at is null/);
  // No table-level NOT NULL / status-implies-verification CHECK — tip stays
  // INSERT-only and preserves new / bounce / unsubscribe rows.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+verified_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}status\s+in\s*\(\s*'contacted'[\s\S]{0,120}verified_at\s+is\s+not\s+null/i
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
    /revoke all on function private\.enforce_outreach_lead_verified_at_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_verified_at/);
  // Column stays nullable; lead writers INSERT new without verification time.
  assert.match(outreachMigration, /verified_at timestamptz,/);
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

test("pgTAP plan equals assertion call sites and covers null verification insert plus UPDATE escape", () => {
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
  assert.match(pgTap, /Outreach lead verification time is required/);
  assert.match(pgTap, /contacted status without verified_at/);
  assert.match(pgTap, /replied status without verified_at/);
  assert.match(pgTap, /interested status without verified_at/);
  assert.match(pgTap, /not_interested status without verified_at/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  // Soft contested merge with #1676 / #1347: fail fixtures stamp approved_at so
  // the approved_at tip does not shadow this tip's exact error message.
  assert.match(pgTap, /status, approved_at/);
});
