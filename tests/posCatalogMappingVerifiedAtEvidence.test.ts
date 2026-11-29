import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validatePosCatalogMappingVerifiedAtEvidence } from "../services/domain/posCatalogMappingVerifiedAtEvidence";

const migrationPath =
  "supabase/migrations/20261129190000_pos_catalog_mapping_verified_at_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/pos_catalog_mapping_verified_at_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/posCatalogMappingVerifiedAtEvidence.ts",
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

test("validatePosCatalogMappingVerifiedAtEvidence rejects verified rows without verified_at", () => {
  assert.equal(
    validatePosCatalogMappingVerifiedAtEvidence({
      verificationStatus: "verified",
      verifiedAt: null,
    }),
    "missing_verified_at"
  );
  assert.equal(
    validatePosCatalogMappingVerifiedAtEvidence({
      verificationStatus: "verified",
      verifiedAt: "   ",
    }),
    "missing_verified_at"
  );
  assert.equal(
    validatePosCatalogMappingVerifiedAtEvidence({
      verificationStatus: "verified",
      verifiedAt: "",
    }),
    "missing_verified_at"
  );
  assert.equal(
    validatePosCatalogMappingVerifiedAtEvidence({
      verificationStatus: "verified",
    }),
    "missing_verified_at"
  );
});

test("validatePosCatalogMappingVerifiedAtEvidence accepts draft, rejected, expired, and time-stamped verified rows", () => {
  assert.equal(
    validatePosCatalogMappingVerifiedAtEvidence({
      verificationStatus: "draft",
      verifiedAt: null,
    }),
    null
  );
  assert.equal(
    validatePosCatalogMappingVerifiedAtEvidence({
      verificationStatus: "rejected",
      verifiedAt: null,
    }),
    null
  );
  assert.equal(
    validatePosCatalogMappingVerifiedAtEvidence({
      verificationStatus: "expired",
      verifiedAt: null,
    }),
    null
  );
  assert.equal(validatePosCatalogMappingVerifiedAtEvidence({}), null);
  assert.equal(
    validatePosCatalogMappingVerifiedAtEvidence({
      verificationStatus: "verified",
      verifiedAt: "2026-08-10T00:00:00Z",
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT verification-time guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_pos_catalog_mapping_verified_at_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.pos_catalog_item_mappings[\s\S]*enforce_pos_catalog_mapping_verified_at_evidence/
  );
  assert.match(migration, /POS catalog mapping verification time is required/);
  assert.match(migration, /new\.verification_status = 'verified'/);
  // No table-level NOT NULL / status-implies-timestamp CHECK — tip stays
  // INSERT-only and orthogonal to the companion verified_by actor tip.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+verified_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,160}verified_at\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.review_pos_catalog_mapping/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_pos_catalog_mapping_verified_at_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_verified_at/);
  // Column is nullable; verification vocabulary includes verified.
  assert.match(
    foundationMigration,
    /create table if not exists public\.pos_catalog_item_mappings \([\s\S]*verified_at timestamptz,/
  );
  assert.match(
    foundationMigration,
    /verification_status text not null default 'draft'\s+check \(verification_status in \('draft', 'verified', 'rejected', 'expired'\)\)/
  );
  // Review workflow stamps verified_at on UPDATE; sync writers INSERT draft only.
  assert.match(reviewWorkflow, /verified_at = decision_time/);
  assert.match(
    reviewWorkflow,
    /verification_status = 'verified'[\s\S]*verified_at = decision_time/
  );
});

test("pgTAP plan equals assertion call sites and covers null verified_at plus anonymization", () => {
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
  assert.match(pgTap, /POS catalog mapping verification time is required/);
  assert.match(pgTap, /delete from auth\.users/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /preserving verified_at/);
});

test("verified mapping fixtures stamp verified_at so tip landing does not break sibling suites", () => {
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
