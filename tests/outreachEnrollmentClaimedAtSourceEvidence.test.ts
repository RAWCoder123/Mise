import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachEnrollmentClaimedAtSourceEvidence } from "../services/domain/outreachEnrollmentClaimedAtSourceEvidence";

const migrationPath =
  "supabase/migrations/20261210390000_outreach_enrollment_claimed_at_source_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_enrollment_claimed_at_source_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachEnrollmentClaimedAtSourceEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);

test("validateOutreachEnrollmentClaimedAtSourceEvidence rejects claimed_at without claimed_from_status", () => {
  assert.equal(
    validateOutreachEnrollmentClaimedAtSourceEvidence({
      status: "queued",
      claimedAt: "2026-11-29T15:00:00.000Z",
      claimedFromStatus: null,
    }),
    "missing_claimed_from_status"
  );
  assert.equal(
    validateOutreachEnrollmentClaimedAtSourceEvidence({
      status: "processing",
      claimedAt: new Date("2026-11-29T15:00:00.000Z"),
      claimedFromStatus: "   ",
    }),
    "missing_claimed_from_status"
  );
  assert.equal(
    validateOutreachEnrollmentClaimedAtSourceEvidence({
      status: "ready",
      claimedAt: "2026-11-29T15:00:00.000Z",
      claimedFromStatus: "",
    }),
    "missing_claimed_from_status"
  );
  assert.equal(
    validateOutreachEnrollmentClaimedAtSourceEvidence({
      claimedAt: "2026-11-29T15:00:00.000Z",
    }),
    "missing_claimed_from_status"
  );
});

test("validateOutreachEnrollmentClaimedAtSourceEvidence accepts null claim time and stamped pairs", () => {
  assert.equal(
    validateOutreachEnrollmentClaimedAtSourceEvidence({
      status: "queued",
      claimedAt: null,
      claimedFromStatus: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentClaimedAtSourceEvidence({
      status: "processing",
      claimedAt: null,
      claimedFromStatus: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentClaimedAtSourceEvidence({
      status: "ready",
      claimedFromStatus: null,
    }),
    null
  );
  assert.equal(validateOutreachEnrollmentClaimedAtSourceEvidence({}), null);
  assert.equal(
    validateOutreachEnrollmentClaimedAtSourceEvidence({
      status: "processing",
      claimedAt: "2026-11-29T15:00:00.000Z",
      claimedFromStatus: "queued",
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentClaimedAtSourceEvidence({
      status: "queued",
      claimedAt: new Date("2026-11-29T15:00:00.000Z"),
      claimedFromStatus: "ready",
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentClaimedAtSourceEvidence({
      claimedAt: "2026-11-29T15:00:00.000Z",
      claimedFromStatus: "contacted",
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT claimed_at source guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_enrollment_claimed_at_source_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_enrollments[\s\S]*enforce_outreach_enrollment_claimed_at_source_evidence/
  );
  assert.match(migration, /Outreach enrollment claim source is required/);
  assert.match(migration, /new\.claimed_at is not null/);
  assert.match(migration, /new\.claimed_from_status is null/);
  // Status-gated processing tips remain #1335/#1336 boundaries.
  assert.doesNotMatch(migration, /new\.status = 'processing'/);
  assert.doesNotMatch(migration, /new\.status = 'queued'/);
  assert.doesNotMatch(migration, /new\.last_sent_at/);
  assert.doesNotMatch(migration, /new\.approved_at/);
  // No table-level NOT NULL / claimed_at-implies-source CHECK — tip stays
  // INSERT-only and preserves queued/ready/contacted rows and UPDATE escapes.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+claimed_from_status\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}claimed_at\s+is\s+not\s+null[\s\S]{0,120}claimed_from_status\s+is\s+not\s+null/i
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
    /revoke all on function private\.enforce_outreach_enrollment_claimed_at_source_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_claimed_from_status/);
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

test("pgTAP plan equals assertion call sites and covers claimed_at without source plus UPDATE escape", () => {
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
  assert.match(pgTap, /Outreach enrollment claim source is required/);
  assert.match(pgTap, /claimed_at on queued without claimed_from_status/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(
    pgTap,
    /Soft-seq: stamp approved_at \(tip #1789 \/ alone-OK #1671\)/
  );
  assert.match(pgTap, /Soft-seq: stamp approved_at on ready/);
  assert.match(pgTap, /tip #1786/);
  assert.match(pgTap, /Soft-seq tip-boundary escape/);
  assert.match(pgTap, /Soft contested with tip #1790/);
  assert.match(pgTap, /mint contacted without claimed_at/);
});
