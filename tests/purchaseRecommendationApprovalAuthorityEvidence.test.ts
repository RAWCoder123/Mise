import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validatePurchaseRecommendationApprovalAuthorityEvidence } from "../services/domain/purchaseRecommendationApprovalAuthorityEvidence";

const migrationPath =
  "supabase/migrations/20261129230000_purchase_recommendation_approval_authority_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/purchase_recommendation_approval_authority_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/purchaseRecommendationApprovalAuthorityEvidence.ts",
  "utf8"
);
const authorityMigration = readFileSync(
  "supabase/migrations/20260821120000_mise_003a_purchase_approval_authority.sql",
  "utf8"
);

test("validatePurchaseRecommendationApprovalAuthorityEvidence rejects approval_evaluated_at without approval_authority", () => {
  assert.equal(
    validatePurchaseRecommendationApprovalAuthorityEvidence({
      status: "pending",
      approvalAuthority: null,
      approvalEvaluatedAt: "2026-11-29T21:00:00.000Z",
    }),
    "missing_approval_authority"
  );
  assert.equal(
    validatePurchaseRecommendationApprovalAuthorityEvidence({
      status: "approved",
      approvalAuthority: "   ",
      approvalEvaluatedAt: new Date("2026-11-29T21:00:00.000Z"),
    }),
    "missing_approval_authority"
  );
  assert.equal(
    validatePurchaseRecommendationApprovalAuthorityEvidence({
      status: "dismissed",
      approvalAuthority: "",
      approvalEvaluatedAt: "2026-11-29T21:00:00.000Z",
    }),
    "missing_approval_authority"
  );
  assert.equal(
    validatePurchaseRecommendationApprovalAuthorityEvidence({
      approvalEvaluatedAt: "2026-11-29T21:00:00.000Z",
    }),
    "missing_approval_authority"
  );
});

test("validatePurchaseRecommendationApprovalAuthorityEvidence accepts null evaluated_at and stamped pairs", () => {
  assert.equal(
    validatePurchaseRecommendationApprovalAuthorityEvidence({
      status: "pending",
      approvalAuthority: null,
      approvalEvaluatedAt: null,
    }),
    null
  );
  assert.equal(
    validatePurchaseRecommendationApprovalAuthorityEvidence({
      status: "approved",
      approvalAuthority: null,
      approvalEvaluatedAt: null,
    }),
    null
  );
  assert.equal(
    validatePurchaseRecommendationApprovalAuthorityEvidence({
      status: "pending",
      approvalAuthority: null,
    }),
    null
  );
  assert.equal(validatePurchaseRecommendationApprovalAuthorityEvidence({}), null);
  assert.equal(
    validatePurchaseRecommendationApprovalAuthorityEvidence({
      status: "approved",
      approvalAuthority: { ready: true, version: "mise.purchase_authority.v1" },
      approvalEvaluatedAt: "2026-11-29T21:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validatePurchaseRecommendationApprovalAuthorityEvidence({
      status: "pending",
      approvalAuthority: { ready: true },
      approvalEvaluatedAt: new Date("2026-11-29T21:00:00.000Z"),
    }),
    null
  );
  assert.equal(
    validatePurchaseRecommendationApprovalAuthorityEvidence({
      approvalAuthority: '{"ready":true}',
      approvalEvaluatedAt: "2026-11-29T21:00:00.000Z",
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT approval_authority guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_purchase_recommendation_approval_authority_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.purchase_recommendations[\s\S]*enforce_purchase_recommendation_approval_authority_evidence/
  );
  assert.match(
    migration,
    /Purchase recommendation approval authority is required/
  );
  assert.match(migration, /new\.approval_evaluated_at is not null/);
  assert.match(migration, /new\.approval_authority is null/);
  // Status-gated tips remain outside this tip boundary.
  assert.doesNotMatch(migration, /new\.status = 'approved'/);
  assert.doesNotMatch(migration, /new\.status = 'pending'/);
  assert.doesNotMatch(migration, /new\.supplier_order_id/);
  // No table-level NOT NULL / time-implies-authority CHECK — tip stays
  // INSERT-only and preserves pending/approved rows and UPDATE escapes.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+approval_authority\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}approval_evaluated_at\s+is\s+not\s+null[\s\S]{0,120}approval_authority\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.approve_purchase_recommendation/i
  );
  assert.doesNotMatch(
    migration,
    /from\("purchase_recommendations"\)[\s\S]{0,80}\.(insert|update)/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_purchase_recommendation_approval_authority_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_approval_authority/);
  // Columns stay nullable; approve writers stamp both on UPDATE.
  assert.match(
    authorityMigration,
    /add column if not exists approval_authority jsonb/
  );
  assert.match(
    authorityMigration,
    /add column if not exists approval_evaluated_at timestamptz/
  );
  assert.match(
    authorityMigration,
    /approval_authority = authority,[\s\S]*approval_evaluated_at = evaluated_at/
  );
});

test("pgTAP plan equals assertion call sites and covers approval_evaluated_at without authority plus UPDATE escape", () => {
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
  assert.match(pgTap, /Purchase recommendation approval authority is required/);
  assert.match(pgTap, /approval_evaluated_at on pending without approval_authority/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /open approved without approval_authority/);
});
