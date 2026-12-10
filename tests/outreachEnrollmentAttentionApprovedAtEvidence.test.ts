import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachEnrollmentAttentionApprovedAtEvidence } from "../services/domain/outreachEnrollmentAttentionApprovedAtEvidence";

const migrationPath =
  "supabase/migrations/20261210070000_outreach_enrollment_attention_approved_at_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_enrollment_attention_approved_at_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachEnrollmentAttentionApprovedAtEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);

test("validateOutreachEnrollmentAttentionApprovedAtEvidence rejects attention_required without approved_at", () => {
  assert.equal(
    validateOutreachEnrollmentAttentionApprovedAtEvidence({
      status: "attention_required",
      approvedAt: null,
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachEnrollmentAttentionApprovedAtEvidence({
      status: "attention_required",
      approvedAt: "   ",
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachEnrollmentAttentionApprovedAtEvidence({
      status: "attention_required",
      approvedAt: "",
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateOutreachEnrollmentAttentionApprovedAtEvidence({
      status: "attention_required",
    }),
    "missing_approved_at"
  );
});

test("validateOutreachEnrollmentAttentionApprovedAtEvidence accepts non-attention and stamped attention", () => {
  assert.equal(
    validateOutreachEnrollmentAttentionApprovedAtEvidence({
      status: "queued",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentAttentionApprovedAtEvidence({
      status: "awaiting_review",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentAttentionApprovedAtEvidence({
      status: "ready",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentAttentionApprovedAtEvidence({
      status: "processing",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentAttentionApprovedAtEvidence({
      status: "contacted",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentAttentionApprovedAtEvidence({
      status: "completed",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentAttentionApprovedAtEvidence({
      status: "replied",
      approvedAt: null,
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentAttentionApprovedAtEvidence({
      status: "suppressed",
      approvedAt: null,
    }),
    null
  );
  assert.equal(validateOutreachEnrollmentAttentionApprovedAtEvidence({}), null);
  assert.equal(
    validateOutreachEnrollmentAttentionApprovedAtEvidence({
      status: "attention_required",
      approvedAt: "2026-12-10T07:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateOutreachEnrollmentAttentionApprovedAtEvidence({
      status: "attention_required",
      approvedAt: new Date("2026-12-10T07:05:00.000Z"),
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT attention approved_at guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_enrollment_attention_approved_at_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_enrollments[\s\S]*enforce_outreach_enrollment_attention_approved_at_evidence/
  );
  assert.match(
    migration,
    /Outreach enrollment attention approval time is required/
  );
  assert.match(migration, /new\.status = 'attention_required'/);
  assert.match(migration, /new\.approved_at is null/);
  // No table-level NOT NULL / status-implies-approval CHECK — tip stays
  // INSERT-only and preserves queued / reply / suppression rows.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+approved_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}status\s*=\s*'attention_required'[\s\S]{0,120}approved_at\s+is\s+not\s+null/i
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
    /revoke all on function private\.enforce_outreach_enrollment_attention_approved_at_evidence\(\)[\s\S]*service_role/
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
    /'interested', 'not_interested', 'completed', 'suppressed', 'attention_required'/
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
  assert.match(
    pgTap,
    /Outreach enrollment attention approval time is required/
  );
  assert.match(pgTap, /attention_required status without approved_at/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /Soft-seq/);
  assert.match(pgTap, /can mint processing under this tip/);
  assert.match(pgTap, /can mint ready under this tip/);
});
