import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachEnrollmentProcessingApprovedAtEvidence } from "../services/domain/outreachEnrollmentProcessingApprovedAtEvidence";

const migrationPath =
  "supabase/migrations/20261210340000_outreach_enrollment_processing_approved_at_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_enrollment_processing_approved_at_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachEnrollmentProcessingApprovedAtEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);

test("validateOutreachEnrollmentProcessingApprovedAtEvidence rejects processing without approved_at", () => {
  assert.equal(
    validateOutreachEnrollmentProcessingApprovedAtEvidence({
      status: "processing",
      approvedAt: null,
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachEnrollmentProcessingApprovedAtEvidence({
      status: "processing",
      approvedAt: "   ",
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachEnrollmentProcessingApprovedAtEvidence({
      status: "processing",
      approvedAt: "",
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachEnrollmentProcessingApprovedAtEvidence({
      status: "processing",
    }),
    "missing_approved_at"
  );
});

test("validateOutreachEnrollmentProcessingApprovedAtEvidence accepts non-processing and stamped processing", () => {
  assert.equal(
    validateOutreachEnrollmentProcessingApprovedAtEvidence({
      status: "queued",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentProcessingApprovedAtEvidence({
      status: "awaiting_review",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentProcessingApprovedAtEvidence({
      status: "ready",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentProcessingApprovedAtEvidence({
      status: "contacted",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentProcessingApprovedAtEvidence({
      status: "completed",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentProcessingApprovedAtEvidence({
      status: "replied",
      approvedAt: null,
    }),
    null
  );
  assert.equal(validateOutreachEnrollmentProcessingApprovedAtEvidence({}), null);
  assert.equal(
    validateOutreachEnrollmentProcessingApprovedAtEvidence({
      status: "processing",
      approvedAt: "2026-12-10T03:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentProcessingApprovedAtEvidence({
      status: "processing",
      approvedAt: new Date("2026-12-10T03:05:00.000Z"),
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT processing approved_at guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_enrollment_processing_approved_at_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_enrollments[\s\S]*enforce_outreach_enrollment_processing_approved_at_evidence/
  );
  assert.match(
    migration,
    /Outreach enrollment processing approval time is required/
  );
  assert.match(migration, /new\.status = 'processing'/);
  assert.match(migration, /new\.approved_at is null/);
  // Ready/contacted/completed remain tip #1786 / #1668's boundary; this tip must not absorb them.
  assert.doesNotMatch(migration, /new\.status = 'ready'/);
  assert.doesNotMatch(migration, /new\.status = 'contacted'/);
  assert.doesNotMatch(migration, /new\.status = 'completed'/);
  // No table-level NOT NULL / status-implies-approval CHECK — tip stays
  // INSERT-only and preserves queued / reply / suppression rows.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+approved_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}status\s*=\s*'processing'[\s\S]{0,120}approved_at\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_claim_outreach/i
  );
  assert.doesNotMatch(
    migration,
    /from\("outreach_enrollments"\)[\s\S]{0,80}\.insert/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_outreach_enrollment_processing_approved_at_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_approved_at/);
  // Column stays nullable; enrollment writers INSERT queued without approval time.
  assert.match(outreachMigration, /approved_at timestamptz,/);
  assert.match(
    outreachMigration,
    /create table if not exists public\.outreach_enrollments/
  );
  assert.match(
    outreachMigration,
    /'queued', 'awaiting_review', 'ready', 'processing', 'contacted', 'replied'/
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
  assert.match(pgTap, /Outreach enrollment processing approval time is required/);
  assert.match(pgTap, /processing status without approved_at/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  // Soft-seq stamps for #1672/#1673 and tip #1786 / alone-OK #1668 coexistence.
  assert.match(pgTap, /Soft-seq: stamp claimed_at \/ claimed_from_status on processing null-reject/);
  assert.match(pgTap, /Soft-seq: stamp claimed_at \/ claimed_from_status on processing success/);
  assert.match(pgTap, /Soft-seq: stamp approved_at on sibling ready fixture/);
  assert.match(pgTap, /Soft-seq: stamp claimed_at \/ claimed_from_status on explicit-null approved_at/);
});
