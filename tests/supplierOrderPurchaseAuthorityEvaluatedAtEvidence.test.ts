import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateSupplierOrderPurchaseAuthorityEvaluatedAtEvidence } from "../services/domain/supplierOrderPurchaseAuthorityEvaluatedAtEvidence";

const migrationPath =
  "supabase/migrations/20261129240000_supplier_order_purchase_authority_evaluated_at_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/supplier_order_purchase_authority_evaluated_at_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/supplierOrderPurchaseAuthorityEvaluatedAtEvidence.ts",
  "utf8"
);
const authorityMigration = readFileSync(
  "supabase/migrations/20260821120000_mise_003a_purchase_approval_authority.sql",
  "utf8"
);
const durableSupplierMigration = readFileSync(
  "supabase/migrations/20260824034152_mise_003c_durable_supplier_identity.sql",
  "utf8"
);

test("validateSupplierOrderPurchaseAuthorityEvaluatedAtEvidence rejects non-empty purchase_authority without evaluated_at", () => {
  assert.equal(
    validateSupplierOrderPurchaseAuthorityEvaluatedAtEvidence({
      status: "draft",
      purchaseAuthority: {
        "c0000000-0000-4000-8000-000000000101": { ready: true },
      },
      purchaseAuthorityEvaluatedAt: null,
    }),
    "missing_purchase_authority_evaluated_at"
  );
  assert.equal(
    validateSupplierOrderPurchaseAuthorityEvaluatedAtEvidence({
      status: "sent",
      purchaseAuthority: {
        "c0000000-0000-4000-8000-000000000102": { ready: true },
      },
      purchaseAuthorityEvaluatedAt: "   ",
    }),
    "missing_purchase_authority_evaluated_at"
  );
  assert.equal(
    validateSupplierOrderPurchaseAuthorityEvaluatedAtEvidence({
      status: "completed",
      purchaseAuthority:
        '{"c0000000-0000-4000-8000-000000000103":{"ready":true}}',
      purchaseAuthorityEvaluatedAt: "",
    }),
    "missing_purchase_authority_evaluated_at"
  );
  assert.equal(
    validateSupplierOrderPurchaseAuthorityEvaluatedAtEvidence({
      purchaseAuthority: { line: { ready: true } },
    }),
    "missing_purchase_authority_evaluated_at"
  );
});

test("validateSupplierOrderPurchaseAuthorityEvaluatedAtEvidence accepts empty authority and stamped pairs", () => {
  assert.equal(
    validateSupplierOrderPurchaseAuthorityEvaluatedAtEvidence({
      status: "draft",
      purchaseAuthority: {},
      purchaseAuthorityEvaluatedAt: null,
    }),
    null
  );
  assert.equal(
    validateSupplierOrderPurchaseAuthorityEvaluatedAtEvidence({
      status: "draft",
      purchaseAuthority: "{}",
      purchaseAuthorityEvaluatedAt: null,
    }),
    null
  );
  assert.equal(
    validateSupplierOrderPurchaseAuthorityEvaluatedAtEvidence({
      status: "draft",
      purchaseAuthority: {},
      purchaseAuthorityEvaluatedAt: "2026-11-29T22:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateSupplierOrderPurchaseAuthorityEvaluatedAtEvidence({
      status: "draft",
      purchaseAuthorityEvaluatedAt: null,
    }),
    null
  );
  assert.equal(validateSupplierOrderPurchaseAuthorityEvaluatedAtEvidence({}), null);
  assert.equal(
    validateSupplierOrderPurchaseAuthorityEvaluatedAtEvidence({
      status: "draft",
      purchaseAuthority: {
        "c0000000-0000-4000-8000-000000000101": {
          ready: true,
          version: "mise.purchase_authority.v1",
        },
      },
      purchaseAuthorityEvaluatedAt: "2026-11-29T22:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateSupplierOrderPurchaseAuthorityEvaluatedAtEvidence({
      status: "sent",
      purchaseAuthority: { line: { ready: true } },
      purchaseAuthorityEvaluatedAt: new Date("2026-11-29T22:00:00.000Z"),
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT purchase_authority_evaluated_at guard without a CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_supplier_order_purchase_authority_evaluated_at_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.supplier_orders[\s\S]*enforce_supplier_order_purchase_authority_evaluated_at_evidence/
  );
  assert.match(
    migration,
    /Supplier order purchase authority evaluation time is required/
  );
  assert.match(migration, /new\.purchase_authority <> '\{\}'::jsonb/);
  assert.match(migration, /new\.purchase_authority_evaluated_at is null/);
  // Status-gated tips remain outside this tip boundary.
  assert.doesNotMatch(migration, /new\.status = 'draft'/);
  assert.doesNotMatch(migration, /new\.status = 'sent'/);
  assert.doesNotMatch(migration, /new\.sent_at/);
  assert.doesNotMatch(migration, /new\.sent_by_user_id/);
  // No table-level empty-implies-time CHECK — tip stays INSERT-only and
  // preserves empty {} approve INSERT shape plus UPDATE escapes.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+purchase_authority_evaluated_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}purchase_authority\s*<>\s*'\{\}'::jsonb[\s\S]{0,120}purchase_authority_evaluated_at\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.approve_purchase_recommendation/i
  );
  assert.doesNotMatch(
    migration,
    /from\("supplier_orders"\)[\s\S]{0,80}\.(insert|update)/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_supplier_order_purchase_authority_evaluated_at_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_purchase_authority_evaluated_at/);
  // Columns stay as MISE-003A defined them; approve writers INSERT {} + time.
  assert.match(
    authorityMigration,
    /add column if not exists purchase_authority jsonb not null default '\{\}'::jsonb/
  );
  assert.match(
    authorityMigration,
    /add column if not exists purchase_authority_evaluated_at timestamptz/
  );
  assert.match(
    authorityMigration,
    /'\{\}'::jsonb, evaluated_at/
  );
  assert.match(
    durableSupplierMigration,
    /'\{\}'::jsonb, evaluated_at/
  );
});

test("pgTAP plan equals assertion call sites and covers non-empty authority without time plus UPDATE escape", () => {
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
    /Supplier order purchase authority evaluation time is required/
  );
  assert.match(
    pgTap,
    /non-empty purchase_authority on draft without purchase_authority_evaluated_at/
  );
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(
    pgTap,
    /empty purchase_authority with purchase_authority_evaluated_at/
  );
});
