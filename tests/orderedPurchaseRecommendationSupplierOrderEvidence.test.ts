import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOrderedPurchaseRecommendationSupplierOrderEvidence } from "../services/domain/orderedPurchaseRecommendationSupplierOrderEvidence";

const migrationPath =
  "supabase/migrations/20261129200000_ordered_purchase_recommendation_supplier_order_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/ordered_purchase_recommendation_supplier_order_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/orderedPurchaseRecommendationSupplierOrderEvidence.ts",
  "utf8"
);
const schemaMigration = readFileSync(
  "supabase/migrations/202606210001_secure_multi_tenant_rls.sql",
  "utf8"
);
const orderWorkflow = readFileSync(
  "supabase/migrations/20260712121557_stabilize_order_workflow.sql",
  "utf8"
);
const hardenAuthority = readFileSync(
  "supabase/migrations/20260713100023_harden_workflow_authority.sql",
  "utf8"
);

test("validateOrderedPurchaseRecommendationSupplierOrderEvidence rejects ordered rows without supplier_order_id", () => {
  assert.equal(
    validateOrderedPurchaseRecommendationSupplierOrderEvidence({
      status: "ordered",
      supplierOrderId: null,
    }),
    "missing_supplier_order_id"
  );
  assert.equal(
    validateOrderedPurchaseRecommendationSupplierOrderEvidence({
      status: "ordered",
      supplierOrderId: "   ",
    }),
    "missing_supplier_order_id"
  );
  assert.equal(
    validateOrderedPurchaseRecommendationSupplierOrderEvidence({
      status: "ordered",
      supplierOrderId: "",
    }),
    "missing_supplier_order_id"
  );
  assert.equal(
    validateOrderedPurchaseRecommendationSupplierOrderEvidence({
      status: "ordered",
    }),
    "missing_supplier_order_id"
  );
});

test("validateOrderedPurchaseRecommendationSupplierOrderEvidence accepts pending, approved, dismissed, and linked ordered rows", () => {
  assert.equal(
    validateOrderedPurchaseRecommendationSupplierOrderEvidence({
      status: "pending",
      supplierOrderId: null,
    }),
    null
  );
  assert.equal(
    validateOrderedPurchaseRecommendationSupplierOrderEvidence({
      status: "approved",
      supplierOrderId: null,
    }),
    null
  );
  assert.equal(
    validateOrderedPurchaseRecommendationSupplierOrderEvidence({
      status: "dismissed",
      supplierOrderId: null,
    }),
    null
  );
  assert.equal(validateOrderedPurchaseRecommendationSupplierOrderEvidence({}), null);
  assert.equal(
    validateOrderedPurchaseRecommendationSupplierOrderEvidence({
      status: "ordered",
      supplierOrderId: "d0000000-0000-4000-8000-000000000201",
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT ordered supplier-order guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_ordered_purchase_recommendation_supplier_order_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.purchase_recommendations[\s\S]*enforce_ordered_purchase_recommendation_supplier_order_evidence/
  );
  assert.match(
    migration,
    /Ordered purchase recommendation supplier order is required/
  );
  assert.match(migration, /new\.status = 'ordered'/);
  assert.match(migration, /new\.supplier_order_id is null/);
  // No table-level NOT NULL / ordered-implies-order CHECK — tip stays
  // INSERT-only and orthogonal to the rejected approved-without-order tip.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+supplier_order_id\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,160}supplier_order_id\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.mark_supplier_order_sent/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.approve_purchase_recommendation/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_ordered_purchase_recommendation_supplier_order_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_supplier_order_id/);
  // Column is nullable; status vocabulary includes ordered.
  assert.match(
    schemaMigration,
    /status text not null default 'pending' check \(status in \('pending', 'approved', 'dismissed', 'ordered'\)\)/
  );
  assert.match(
    orderWorkflow,
    /add column if not exists supplier_order_id uuid/
  );
  // Pending writers INSERT pending with null supplier_order_id; send UPDATEs
  // approved rows already linked by supplier_order_id.
  assert.match(
    hardenAuthority,
    /insert into public\.purchase_recommendations \([\s\S]*status,[\s\S]*supplier_order_id[\s\S]*'pending',\s*null/
  );
  assert.match(
    orderWorkflow,
    /update public\.purchase_recommendations[\s\S]*set status = 'ordered'[\s\S]*supplier_order_id = p_order_id[\s\S]*status = 'approved'/
  );
});

test("pgTAP plan equals assertion call sites and covers null supplier_order_id plus INSERT-only UPDATE path", () => {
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
  assert.equal(planned, 8);
  assert.match(pgTap, /Ordered purchase recommendation supplier order is required/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /send UPDATE to ordered with linked supplier_order_id/);
  assert.match(pgTap, /open approved without supplier_order_id/);
});
