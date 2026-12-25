import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validatePosCatalogMappingVerifiedActorTimeEvidence } from "../services/domain/posCatalogMappingVerifiedActorTimeEvidence";

const migrationPath =
  "supabase/migrations/20261210460000_pos_catalog_mapping_verified_actor_time_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/pos_catalog_mapping_verified_actor_time_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/posCatalogMappingVerifiedActorTimeEvidence.ts",
  "utf8"
);
const foundationMigration = readFileSync(
  "supabase/migrations/20260726195018_operational_data_foundation_inventory_ledger.sql",
  "utf8"
);
const reviewWorkflow = readFileSync(
  "supabase/migrations/20260820140958_pos_mapping_review_workflow.sql",
  "utf8"
);

test("validatePosCatalogMappingVerifiedActorTimeEvidence rejects actors without matching times", () => {
  assert.equal(
    validatePosCatalogMappingVerifiedActorTimeEvidence({
      verifiedBy: "user-manager-1",
      verifiedAt: null,
    }),
    "missing_verified_at"
  );
  assert.equal(
    validatePosCatalogMappingVerifiedActorTimeEvidence({
      verifiedBy: "user-manager-1",
      verifiedAt: "   ",
    }),
    "missing_verified_at"
  );
  assert.equal(
    validatePosCatalogMappingVerifiedActorTimeEvidence({
      verifiedBy: "user-manager-1",
      verifiedAt: undefined,
    }),
    "missing_verified_at"
  );
  assert.equal(
    validatePosCatalogMappingVerifiedActorTimeEvidence({
      verifiedBy: "user-manager-1",
      verifiedAt: "",
    }),
    "missing_verified_at"
  );
});

test("validatePosCatalogMappingVerifiedActorTimeEvidence allows null actors and matching pairs", () => {
  assert.equal(validatePosCatalogMappingVerifiedActorTimeEvidence({}), null);
  assert.equal(
    validatePosCatalogMappingVerifiedActorTimeEvidence({
      verifiedBy: null,
      verifiedAt: null,
    }),
    null
  );
  assert.equal(
    validatePosCatalogMappingVerifiedActorTimeEvidence({
      verifiedBy: null,
      verifiedAt: "2026-11-30T06:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validatePosCatalogMappingVerifiedActorTimeEvidence({
      verifiedBy: "user-manager-1",
      verifiedAt: "2026-11-30T06:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validatePosCatalogMappingVerifiedActorTimeEvidence({
      verifiedBy: "user-manager-1",
      verifiedAt: new Date("2026-11-30T06:05:00.000Z"),
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT actor-time guard without an actor-implies-time CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_pos_catalog_mapping_verified_actor_time_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.pos_catalog_item_mappings[\s\S]*enforce_pos_catalog_mapping_verified_actor_time_evidence/
  );
  assert.match(migration, /POS catalog mapping verification time is required/);
  assert.match(
    migration,
    /new\.verified_by is not null and new\.verified_at is null/
  );
  // No table-level actor-implies-time CHECK — tip stays INSERT-only.
  assert.doesNotMatch(
    migration,
    /before update on public\.pos_catalog_item_mappings/i
  );
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+verified_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,160}verified_by\s+is\s+not\s+null[\s\S]{0,80}verified_at\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.review_pos_catalog_mapping/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_pos_catalog_mapping_verified_actor_time_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_verified_at/);
  // Hosted writer stamps actor and time together via UPDATE; columns stay nullable.
  assert.match(reviewWorkflow, /verified_at = decision_time/);
  assert.match(reviewWorkflow, /verified_by = actor_user_id/);
  assert.match(
    foundationMigration,
    /verified_by uuid references auth\.users\(id\) on delete set null/
  );
  assert.match(foundationMigration, /verified_at timestamptz,/);
});

test("pgTAP plan equals assertion call sites and covers actor-without-time plus anonymization", () => {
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
  assert.equal(planned, 10);
  assert.match(pgTap, /POS catalog mapping verification time is required/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /cannot mint verified_by without verified_at on draft/);
  assert.match(pgTap, /cannot mint verified_by without verified_at on verified/);
  assert.match(pgTap, /cannot mint verified_by without verified_at on rejected/);
  assert.match(pgTap, /without verifier actor remains allowed/);
  assert.match(
    pgTap,
    /tip coexistence: companion time⇒actor tip rejects verified_at without verified_by/
  );
  assert.match(pgTap, /POS catalog mapping verifier is required/);
  assert.match(pgTap, /clear verified_by while preserving verified_at/);
  assert.match(pgTap, /review_pos_catalog_mapping/);
});
