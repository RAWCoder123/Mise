import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateRestaurantMemoryDecisionActorTimeEvidence } from "../services/domain/restaurantMemoryDecisionActorTimeEvidence";

const migrationPath =
  "supabase/migrations/20261211740000_restaurant_memory_decision_actor_time_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/restaurant_memory_decision_actor_time_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/restaurantMemoryDecisionActorTimeEvidence.ts",
  "utf8"
);
const foundationMigration = readFileSync(
  "supabase/migrations/20260802204120_operational_backend_foundation.sql",
  "utf8"
);

test("validateRestaurantMemoryDecisionActorTimeEvidence rejects actors without matching times", () => {
  assert.equal(
    validateRestaurantMemoryDecisionActorTimeEvidence({
      correctedBy: "user-manager-1",
      correctedAt: null,
    }),
    "missing_corrected_at"
  );
  assert.equal(
    validateRestaurantMemoryDecisionActorTimeEvidence({
      correctedBy: "user-manager-1",
      correctedAt: "   ",
    }),
    "missing_corrected_at"
  );
  assert.equal(
    validateRestaurantMemoryDecisionActorTimeEvidence({
      correctedBy: "user-manager-1",
      correctedAt: undefined,
    }),
    "missing_corrected_at"
  );
  assert.equal(
    validateRestaurantMemoryDecisionActorTimeEvidence({
      correctedBy: "user-manager-1",
      correctedAt: "",
    }),
    "missing_corrected_at"
  );
});

test("validateRestaurantMemoryDecisionActorTimeEvidence accepts null actors and stamped pairs", () => {
  assert.equal(validateRestaurantMemoryDecisionActorTimeEvidence({}), null);
  assert.equal(
    validateRestaurantMemoryDecisionActorTimeEvidence({
      correctedBy: null,
      correctedAt: null,
    }),
    null
  );
  assert.equal(
    validateRestaurantMemoryDecisionActorTimeEvidence({
      correctedBy: null,
      correctedAt: "2026-11-30T00:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateRestaurantMemoryDecisionActorTimeEvidence({
      correctedBy: "user-manager-1",
      correctedAt: "2026-11-30T00:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateRestaurantMemoryDecisionActorTimeEvidence({
      correctedBy: "user-manager-1",
      correctedAt: new Date("2026-11-30T00:05:00.000Z"),
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT actor-time guard without an actor-implies-time CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_restaurant_memory_decision_actor_time_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.restaurant_memories[\s\S]*enforce_restaurant_memory_decision_actor_time_evidence/
  );
  assert.match(migration, /Restaurant memory correction time is required/);
  // No table-level actor-implies-time CHECK — tip stays INSERT-only so
  // anonymization UPDATEs that clear corrected_by remain orthogonal.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+corrected_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,160}corrected_by\s+is\s+not\s+null[\s\S]{0,80}corrected_at\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.update_restaurant_memory/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_restaurant_memory_decision_actor_time_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_corrected_at/);
  // Hosted writer stamps actor and time together via UPDATE; columns stay nullable.
  assert.match(foundationMigration, /corrected_by = auth\.uid\(\), corrected_at = now\(\)/);
  assert.match(foundationMigration, /corrected_by uuid references auth\.users\(id\) on delete set null/);
  assert.match(foundationMigration, /corrected_at timestamptz,/);
});

test("pgTAP plan equals assertion call sites and covers actor-without-time plus UPDATE stamp", () => {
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
  assert.match(pgTap, /Restaurant memory correction time is required/);
  assert.match(pgTap, /update_restaurant_memory/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /delete from auth\.users/);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /cannot mint corrected_by without corrected_at on active/);
  assert.match(
    pgTap,
    /tip coexistence: companion time⇒actor tip rejects corrected_at without corrected_by/
  );
  assert.match(pgTap, /Restaurant memory decision actor is required/);
});
