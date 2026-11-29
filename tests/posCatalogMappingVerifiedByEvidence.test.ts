import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validatePosCatalogMappingVerifiedByEvidence } from "../services/domain/posCatalogMappingVerifiedByEvidence";

const migrationPath =
  "supabase/migrations/20261129180000_pos_catalog_mapping_verified_by_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/pos_catalog_mapping_verified_by_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/posCatalogMappingVerifiedByEvidence.ts",
  "utf8"
);
const foundationMigration = readFileSync(
  "supabase/migrations/20260726195018_operational_data_foundation_inventory_ledger.sql",
  "utf8"
);
const authoritativeFixture = readFileSync(
  "supabase/tests/database/authoritative_pos_recipe_identity.test.sql",
  "utf8"
);
const purchaseApprovalFixture = readFileSync(
  "supabase/tests/database/purchase_approval_authority.test.sql",
  "utf8"
);
const reviewWorkflow = readFileSync(
  "supabase/migrations/20260820140958_pos_mapping_review_workflow.sql",
  "utf8"
);

test("validatePosCatalogMappingVerifiedByEvidence rejects verified rows without verified_by", () => {
  assert.equal(
    validatePosCatalogMappingVerifiedByEvidence({
      verificationStatus: "verified",
      verifiedBy: null,
    }),
    "missing_verified_by"
  );
  assert.equal(
    validatePosCatalogMappingVerifiedByEvidence({
      verificationStatus: "verified",
      verifiedBy: "   ",
    }),
    "missing_verified_by"
  );
  assert.equal(
    validatePosCatalogMappingVerifiedByEvidence({
      verificationStatus: "verified",
      verifiedBy: "",
    }),
    "missing_verified_by"
  );
  assert.equal(
    validatePosCatalogMappingVerifiedByEvidence({
      verificationStatus: "verified",
    }),
    "missing_verified_by"
  );
});

test("validatePosCatalogMappingVerifiedByEvidence accepts draft, rejected, expired, and attributed verified rows", () => {
  assert.equal(
    validatePosCatalogMappingVerifiedByEvidence({
      verificationStatus: "draft",
      verifiedBy: null,
    }),
    null
  );
  assert.equal(
    validatePosCatalogMappingVerifiedByEvidence({
      verificationStatus: "rejected",
      verifiedBy: null,
    }),
    null
  );
  assert.equal(
    validatePosCatalogMappingVerifiedByEvidence({
      verificationStatus: "expired",
      verifiedBy: null,
    }),
    null
  );
  assert.equal(
    validatePosCatalogMappingVerifiedByEvidence({}),
    null
  );
  assert.equal(
    validatePosCatalogMappingVerifiedByEvidence({
      verificationStatus: "verified",
      verifiedBy: "user-manager-1",
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT verifier guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_pos_catalog_mapping_verified_by_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.pos_catalog_item_mappings[\s\S]*enforce_pos_catalog_mapping_verified_by_evidence/
  );
  assert.match(migration, /POS catalog mapping verifier is required/);
  assert.match(migration, /new\.verification_status = 'verified'/);
  // No table-level NOT NULL / status-implies-actor CHECK — that would
  // block auth anonymization UPDATEs.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+verified_by\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,160}verified_by\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.review_pos_catalog_mapping/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_pos_catalog_mapping_verified_by_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_verified_by/);
  // Column is nullable with ON DELETE SET NULL; verification vocabulary includes verified.
  assert.match(
    foundationMigration,
    /create table if not exists public\.pos_catalog_item_mappings \([\s\S]*verified_by uuid references auth\.users\(id\) on delete set null/
  );
  assert.match(
    foundationMigration,
    /verification_status text not null default 'draft'\s+check \(verification_status in \('draft', 'verified', 'rejected', 'expired'\)\)/
  );
  // Review workflow stamps verified_by on UPDATE; sync writers INSERT draft only.
  assert.match(reviewWorkflow, /verified_by = actor_user_id/);
  assert.match(
    reviewWorkflow,
    /verification_status = 'verified'[\s\S]*verified_by = actor_user_id/
  );
});

test("pgTAP plan equals assertion call sites and covers null verifier plus anonymization", () => {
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
  assert.match(pgTap, /POS catalog mapping verifier is required/);
  assert.match(pgTap, /delete from auth\.users/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
});

test("verified mapping fixtures stamp verified_by so tip landing does not break sibling suites", () => {
  assert.match(
    authoritativeFixture,
    /insert into public\.pos_catalog_item_mappings \(\s*id, restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,\s*external_name, menu_item_id, verification_status, confidence, effective_from,\s*verified_at, verified_by\s*\)/
  );
  assert.match(
    purchaseApprovalFixture,
    /insert into public\.pos_catalog_item_mappings \(\s*id, restaurant_id, pos_location_id, external_catalog_item_id, external_variation_id,\s*external_name, menu_item_id, verification_status, confidence, effective_from,\s*verified_at, verified_by\s*\)/
  );
  assert.match(
    authoritativeFixture,
    /'e1111111-1111-4111-8111-111111111111'/
  );
  assert.match(
    purchaseApprovalFixture,
    /'3a111111-1111-4111-8111-111111111111'/
  );
});
