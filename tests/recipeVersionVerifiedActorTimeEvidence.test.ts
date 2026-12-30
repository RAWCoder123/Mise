import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateRecipeVersionVerifiedActorTimeEvidence } from "../services/domain/recipeVersionVerifiedActorTimeEvidence";

const migrationPath =
  "supabase/migrations/20261211710000_recipe_version_verified_actor_time_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/recipe_version_verified_actor_time_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/recipeVersionVerifiedActorTimeEvidence.ts",
  "utf8"
);
const foundationMigration = readFileSync(
  "supabase/migrations/20260726195018_operational_data_foundation_inventory_ledger.sql",
  "utf8"
);

test("validateRecipeVersionVerifiedActorTimeEvidence rejects actors without matching times", () => {
  assert.equal(
    validateRecipeVersionVerifiedActorTimeEvidence({
      verifiedBy: "user-manager-1",
      verifiedAt: null,
    }),
    "missing_verified_at"
  );
  assert.equal(
    validateRecipeVersionVerifiedActorTimeEvidence({
      verifiedBy: "user-manager-1",
      verifiedAt: "   ",
    }),
    "missing_verified_at"
  );
  assert.equal(
    validateRecipeVersionVerifiedActorTimeEvidence({
      verifiedBy: "user-manager-1",
      verifiedAt: undefined,
    }),
    "missing_verified_at"
  );
  assert.equal(
    validateRecipeVersionVerifiedActorTimeEvidence({
      verifiedBy: "user-manager-1",
      verifiedAt: "",
    }),
    "missing_verified_at"
  );
});

test("validateRecipeVersionVerifiedActorTimeEvidence allows null actors and matching pairs", () => {
  assert.equal(validateRecipeVersionVerifiedActorTimeEvidence({}), null);
  assert.equal(
    validateRecipeVersionVerifiedActorTimeEvidence({
      verifiedBy: null,
      verifiedAt: null,
    }),
    null
  );
  assert.equal(
    validateRecipeVersionVerifiedActorTimeEvidence({
      verifiedBy: null,
      verifiedAt: "2026-11-30T08:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateRecipeVersionVerifiedActorTimeEvidence({
      verifiedBy: "user-manager-1",
      verifiedAt: "2026-11-30T08:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateRecipeVersionVerifiedActorTimeEvidence({
      verifiedBy: "user-manager-1",
      verifiedAt: new Date("2026-11-30T08:05:00.000Z"),
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT actor-time guard without an actor-implies-time CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_recipe_version_verified_actor_time_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.recipe_versions[\s\S]*enforce_recipe_version_verified_actor_time_evidence/
  );
  assert.match(migration, /Recipe version verification time is required/);
  assert.match(
    migration,
    /new\.verified_by is not null and new\.verified_at is null/
  );
  // No table-level actor-implies-time CHECK — tip stays INSERT-only.
  assert.doesNotMatch(
    migration,
    /before update on public\.recipe_versions/i
  );
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+verified_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,160}verified_by\s+is\s+not\s+null[\s\S]{0,80}verified_at\s+is\s+not\s+null/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_recipe_version_verified_actor_time_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_verified_at/);
  // Columns stay nullable for draft inserts and account-deletion anonymization.
  assert.match(
    foundationMigration,
    /create table if not exists public\.recipe_versions \([\s\S]*verified_at timestamptz,[\s\S]*verified_by uuid references auth\.users\(id\) on delete set null/
  );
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
  assert.match(pgTap, /Recipe version verification time is required/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /cannot mint verified_by without verified_at on draft/);
  assert.match(pgTap, /cannot mint verified_by without verified_at on verified/);
  assert.match(pgTap, /cannot mint verified_by without verified_at on retired/);
  assert.match(pgTap, /without verifier actor remains allowed/);
  assert.match(
    pgTap,
    /tip coexistence: companion time⇒actor tip rejects verified_at without verified_by/
  );
  assert.match(pgTap, /Recipe version verifier is required/);
  assert.match(pgTap, /clear verified_by while preserving verified_at/);
  assert.match(pgTap, /verification UPDATE with actor and time remains allowed/);
});
