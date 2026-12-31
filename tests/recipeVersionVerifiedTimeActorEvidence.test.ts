import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateRecipeVersionVerifiedTimeActorEvidence } from "../services/domain/recipeVersionVerifiedTimeActorEvidence";

const migrationPath =
  "supabase/migrations/20261211720000_recipe_version_verified_time_actor_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/recipe_version_verified_time_actor_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/recipeVersionVerifiedTimeActorEvidence.ts",
  "utf8"
);
const foundationMigration = readFileSync(
  "supabase/migrations/20260726195018_operational_data_foundation_inventory_ledger.sql",
  "utf8"
);

test("validateRecipeVersionVerifiedTimeActorEvidence rejects times without matching actors", () => {
  assert.equal(
    validateRecipeVersionVerifiedTimeActorEvidence({
      verifiedAt: "2026-11-30T09:00:00.000Z",
      verifiedBy: null,
    }),
    "missing_verified_by"
  );
  assert.equal(
    validateRecipeVersionVerifiedTimeActorEvidence({
      verifiedAt: "2026-11-30T09:00:00.000Z",
      verifiedBy: "   ",
    }),
    "missing_verified_by"
  );
  assert.equal(
    validateRecipeVersionVerifiedTimeActorEvidence({
      verifiedAt: "2026-11-30T09:00:00.000Z",
      verifiedBy: undefined,
    }),
    "missing_verified_by"
  );
  assert.equal(
    validateRecipeVersionVerifiedTimeActorEvidence({
      verifiedAt: "2026-11-30T09:00:00.000Z",
      verifiedBy: "",
    }),
    "missing_verified_by"
  );
  assert.equal(
    validateRecipeVersionVerifiedTimeActorEvidence({
      verifiedAt: new Date("2026-11-30T09:00:00.000Z"),
      verifiedBy: null,
    }),
    "missing_verified_by"
  );
});

test("validateRecipeVersionVerifiedTimeActorEvidence allows null times and matching pairs", () => {
  assert.equal(validateRecipeVersionVerifiedTimeActorEvidence({}), null);
  assert.equal(
    validateRecipeVersionVerifiedTimeActorEvidence({
      verifiedBy: null,
      verifiedAt: null,
    }),
    null
  );
  assert.equal(
    validateRecipeVersionVerifiedTimeActorEvidence({
      verifiedBy: "user-manager-1",
      verifiedAt: null,
    }),
    null
  );
  assert.equal(
    validateRecipeVersionVerifiedTimeActorEvidence({
      verifiedBy: "user-manager-1",
      verifiedAt: "2026-11-30T09:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateRecipeVersionVerifiedTimeActorEvidence({
      verifiedBy: "user-manager-1",
      verifiedAt: new Date("2026-11-30T09:05:00.000Z"),
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT time-actor guard without a time-implies-actor CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_recipe_version_verified_time_actor_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.recipe_versions[\s\S]*enforce_recipe_version_verified_time_actor_evidence/
  );
  assert.match(migration, /Recipe version verifier is required/);
  assert.match(
    migration,
    /new\.verified_at is not null and new\.verified_by is null/
  );
  // No table-level time-implies-actor CHECK — tip stays INSERT-only so
  // account-deletion anonymization UPDATEs remain allowed.
  assert.doesNotMatch(
    migration,
    /before update on public\.recipe_versions/i
  );
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+verified_by\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,160}verified_at\s+is\s+not\s+null[\s\S]{0,80}verified_by\s+is\s+not\s+null/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_recipe_version_verified_time_actor_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_verified_by/);
  // Columns stay nullable for draft inserts and account-deletion anonymization.
  assert.match(
    foundationMigration,
    /create table if not exists public\.recipe_versions \([\s\S]*verified_at timestamptz,[\s\S]*verified_by uuid references auth\.users\(id\) on delete set null/
  );
});

test("pgTAP plan equals assertion call sites and covers time-without-actor plus anonymization", () => {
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
  assert.match(pgTap, /Recipe version verifier is required/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /cannot mint verified_at without verified_by on draft/);
  assert.match(pgTap, /cannot mint verified_at without verified_by on verified/);
  assert.match(pgTap, /cannot mint verified_at without verified_by on retired/);
  assert.match(pgTap, /without verification time remains allowed/);
  assert.match(
    pgTap,
    /tip coexistence: companion actor⇒time tip rejects verified_by without verified_at/
  );
  assert.match(pgTap, /Recipe version verification time is required/);
  assert.match(pgTap, /clear verified_by while preserving verified_at/);
  assert.match(pgTap, /verification UPDATE with actor and time remains allowed/);
});
