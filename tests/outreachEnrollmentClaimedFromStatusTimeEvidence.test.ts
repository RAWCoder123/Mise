import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachEnrollmentClaimedFromStatusTimeEvidence } from "../services/domain/outreachEnrollmentClaimedFromStatusTimeEvidence";

const migrationPath =
  "supabase/migrations/20261210370000_outreach_enrollment_claimed_from_status_time_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_enrollment_claimed_from_status_time_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachEnrollmentClaimedFromStatusTimeEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);

test("validateOutreachEnrollmentClaimedFromStatusTimeEvidence rejects claimed_from_status without claimed_at", () => {
  assert.equal(
    validateOutreachEnrollmentClaimedFromStatusTimeEvidence({
      status: "queued",
      claimedFromStatus: "ready",
      claimedAt: null,
    }),
    "missing_claimed_at"
  );
  assert.equal(
    validateOutreachEnrollmentClaimedFromStatusTimeEvidence({
      status: "processing",
      claimedFromStatus: "queued",
      claimedAt: "   ",
    }),
    "missing_claimed_at"
  );
  assert.equal(
    validateOutreachEnrollmentClaimedFromStatusTimeEvidence({
      status: "ready",
      claimedFromStatus: "contacted",
      claimedAt: "",
    }),
    "missing_claimed_at"
  );
  assert.equal(
    validateOutreachEnrollmentClaimedFromStatusTimeEvidence({
      claimedFromStatus: "ready",
    }),
    "missing_claimed_at"
  );
});

test("validateOutreachEnrollmentClaimedFromStatusTimeEvidence accepts null claim source and stamped pairs", () => {
  assert.equal(
    validateOutreachEnrollmentClaimedFromStatusTimeEvidence({
      status: "queued",
      claimedAt: null,
      claimedFromStatus: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentClaimedFromStatusTimeEvidence({
      status: "processing",
      claimedAt: null,
      claimedFromStatus: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentClaimedFromStatusTimeEvidence({
      status: "ready",
      claimedAt: null,
    }),
    null
  );
  assert.equal(validateOutreachEnrollmentClaimedFromStatusTimeEvidence({}), null);
  assert.equal(
    validateOutreachEnrollmentClaimedFromStatusTimeEvidence({
      status: "processing",
      claimedAt: "2026-11-29T19:00:00.000Z",
      claimedFromStatus: "queued",
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentClaimedFromStatusTimeEvidence({
      status: "queued",
      claimedAt: new Date("2026-11-29T19:00:00.000Z"),
      claimedFromStatus: "ready",
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentClaimedFromStatusTimeEvidence({
      claimedAt: "2026-11-29T19:00:00.000Z",
      claimedFromStatus: "contacted",
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT claimed_from_status time guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_enrollment_claimed_from_status_time_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_enrollments[\s\S]*enforce_outreach_enrollment_claimed_from_status_time_evidence/
  );
  assert.match(migration, /Outreach enrollment claim time is required/);
  assert.match(migration, /new\.claimed_from_status is not null/);
  assert.match(migration, /new\.claimed_at is null/);
  // Status-gated processing tips remain #1335/#1336 / #1672/#1673 boundaries.
  assert.doesNotMatch(migration, /new\.status = 'processing'/);
  assert.doesNotMatch(migration, /new\.status = 'queued'/);
  assert.doesNotMatch(migration, /new\.last_sent_at/);
  assert.doesNotMatch(migration, /new\.approved_at/);
  // No table-level NOT NULL / claimed_from_status-implies-time CHECK — tip stays
  // INSERT-only and preserves queued/ready/contacted rows and UPDATE escapes.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+claimed_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}claimed_from_status\s+is\s+not\s+null[\s\S]{0,120}claimed_at\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_/i
  );
  assert.doesNotMatch(
    migration,
    /from\("outreach_enrollments"\)[\s\S]{0,80}\.(insert|update)/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_outreach_enrollment_claimed_from_status_time_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_claimed_at/);
  // Column stays nullable; enrollment writers INSERT queued without claim source.
  assert.match(
    outreachMigration,
    /claimed_from_status text check \(claimed_from_status in \('queued', 'ready', 'contacted'\)\)/
  );
  assert.match(outreachMigration, /claimed_at timestamptz,/);
  assert.match(
    outreachMigration,
    /'queued', 'awaiting_review', 'ready', 'processing', 'contacted'/
  );
});

test("pgTAP plan equals assertion call sites and covers claimed_from_status without time plus UPDATE escape", () => {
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
  assert.match(pgTap, /Outreach enrollment claim time is required/);
  assert.match(pgTap, /claimed_from_status on queued without claimed_at/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  // Soft-seq stamps for sibling tip coexistence on tip stacks through #1791.
  assert.match(pgTap, /Soft-seq: stamp approved_at \(tip #1789 \/ alone-OK #1671\)/);
  assert.match(pgTap, /Soft-seq: stamp approved_at on ready/);
  assert.match(pgTap, /tip #1786/);
  assert.match(pgTap, /Soft-seq tip-boundary escape/);
  assert.match(pgTap, /Soft contested with tip #1791/);
  assert.match(pgTap, /mint contacted without claimed_from_status/);
});
