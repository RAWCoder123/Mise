import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachEnrollmentProcessingClaimedFromStatusEvidence } from "../services/domain/outreachEnrollmentProcessingClaimedFromStatusEvidence";

const migrationPath =
  "supabase/migrations/20261210360000_outreach_enrollment_processing_claimed_from_status_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_enrollment_processing_claimed_from_status_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachEnrollmentProcessingClaimedFromStatusEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);

test("validateOutreachEnrollmentProcessingClaimedFromStatusEvidence rejects processing without claimed_from_status", () => {
  assert.equal(
    validateOutreachEnrollmentProcessingClaimedFromStatusEvidence({
      status: "processing",
      claimedFromStatus: null,
    }),
    "missing_claimed_from_status"
  );
  assert.equal(
    validateOutreachEnrollmentProcessingClaimedFromStatusEvidence({
      status: "processing",
      claimedFromStatus: "   ",
    }),
    "missing_claimed_from_status"
  );
  assert.equal(
    validateOutreachEnrollmentProcessingClaimedFromStatusEvidence({
      status: "processing",
      claimedFromStatus: "",
    }),
    "missing_claimed_from_status"
  );
  assert.equal(
    validateOutreachEnrollmentProcessingClaimedFromStatusEvidence({
      status: "processing",
    }),
    "missing_claimed_from_status"
  );
});

test("validateOutreachEnrollmentProcessingClaimedFromStatusEvidence accepts queued/ready/contacted and stamped processing", () => {
  assert.equal(
    validateOutreachEnrollmentProcessingClaimedFromStatusEvidence({
      status: "queued",
      claimedFromStatus: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentProcessingClaimedFromStatusEvidence({
      status: "ready",
      claimedFromStatus: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentProcessingClaimedFromStatusEvidence({
      status: "contacted",
      claimedFromStatus: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentProcessingClaimedFromStatusEvidence({
      status: "completed",
      claimedFromStatus: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentProcessingClaimedFromStatusEvidence({}),
    null
  );
  assert.equal(
    validateOutreachEnrollmentProcessingClaimedFromStatusEvidence({
      status: "processing",
      claimedFromStatus: "queued",
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentProcessingClaimedFromStatusEvidence({
      status: "processing",
      claimedFromStatus: "ready",
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentProcessingClaimedFromStatusEvidence({
      status: "processing",
      claimedFromStatus: "contacted",
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT processing claimed_from_status guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_enrollment_processing_claimed_from_status_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_enrollments[\s\S]*enforce_outreach_enrollment_processing_claimed_from_status_evidence/
  );
  assert.match(migration, /Outreach enrollment claim source is required/);
  assert.match(migration, /new\.status = 'processing'/);
  assert.match(migration, /new\.claimed_from_status is null/);
  // Claimed_at remains tip #1790 / alone-OK #1672's boundary; this tip must
  // not absorb it.
  assert.doesNotMatch(migration, /new\.claimed_at/);
  // Contacted/completed last_sent_at remain tip #1787 / #1788 / #1669/#1670
  // boundaries; this tip must not absorb them in the trigger body.
  assert.doesNotMatch(migration, /new\.status = 'contacted'/);
  assert.doesNotMatch(migration, /new\.status = 'completed'/);
  assert.doesNotMatch(migration, /new\.last_sent_at/);
  // Processing approved_at remains tip #1789 / #1671 — this tip must not
  // absorb that column in the trigger body.
  assert.doesNotMatch(migration, /new\.approved_at/);
  // No table-level NOT NULL / status-implies-source CHECK — tip stays
  // INSERT-only and preserves queued/ready/contacted rows and UPDATE escapes.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+claimed_from_status\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}status\s*=\s*'processing'[\s\S]{0,120}claimed_from_status\s+is\s+not\s+null/i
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
    /revoke all on function private\.enforce_outreach_enrollment_processing_claimed_from_status_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_claimed_from_status/);
  // Soft-seq documentation for tip-stack coexistence.
  assert.match(migration, /Soft contested merge/);
  assert.match(pgTap, /Soft-seq: stamp claimed_at/);
  assert.match(pgTap, /approved_at/);
  assert.match(pgTap, /last_sent_at/);
  // Column stays nullable; enrollment writers INSERT queued without claim source.
  assert.match(
    outreachMigration,
    /claimed_from_status text check \(claimed_from_status in \('queued', 'ready', 'contacted'\)\)/
  );
  assert.match(
    outreachMigration,
    /'queued', 'awaiting_review', 'ready', 'processing', 'contacted'/
  );
});

test("pgTAP plan equals assertion call sites and covers null processing insert plus UPDATE escape", () => {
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
  assert.match(pgTap, /processing status without claimed_from_status/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
});
