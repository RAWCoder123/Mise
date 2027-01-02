import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateRestaurantMemoryDecisionTimeActorEvidence } from "../services/domain/restaurantMemoryDecisionTimeActorEvidence";

const migrationPath =
  "supabase/migrations/20261211630000_restaurant_memory_decision_time_actor_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/restaurant_memory_decision_time_actor_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/restaurantMemoryDecisionTimeActorEvidence.ts",
  "utf8"
);
const foundationMigration = readFileSync(
  "supabase/migrations/20260802204120_operational_backend_foundation.sql",
  "utf8"
);

test("validateRestaurantMemoryDecisionTimeActorEvidence rejects times without matching actors", () => {
  assert.equal(
    validateRestaurantMemoryDecisionTimeActorEvidence({
      correctedBy: null,
      correctedAt: "2026-11-30T04:00:00.000Z",
    }),
    "missing_corrected_by"
  );
  assert.equal(
    validateRestaurantMemoryDecisionTimeActorEvidence({
      correctedBy: "   ",
      correctedAt: "2026-11-30T04:00:00.000Z",
    }),
    "missing_corrected_by"
  );
  assert.equal(
    validateRestaurantMemoryDecisionTimeActorEvidence({
      correctedBy: undefined,
      correctedAt: new Date("2026-11-30T04:00:00.000Z"),
    }),
    "missing_corrected_by"
  );
  assert.equal(
    validateRestaurantMemoryDecisionTimeActorEvidence({
      correctedBy: "",
      correctedAt: "2026-11-30T04:00:00.000Z",
    }),
    "missing_corrected_by"
  );
});

test("validateRestaurantMemoryDecisionTimeActorEvidence allows null times and matching pairs", () => {
  assert.equal(validateRestaurantMemoryDecisionTimeActorEvidence({}), null);
  assert.equal(
    validateRestaurantMemoryDecisionTimeActorEvidence({
      correctedBy: null,
      correctedAt: null,
    }),
    null
  );
  assert.equal(
    validateRestaurantMemoryDecisionTimeActorEvidence({
      correctedBy: "user-manager-1",
      correctedAt: null,
    }),
    null
  );
  assert.equal(
    validateRestaurantMemoryDecisionTimeActorEvidence({
      correctedBy: "user-manager-1",
      correctedAt: "2026-11-30T04:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateRestaurantMemoryDecisionTimeActorEvidence({
      correctedBy: "user-manager-1",
      correctedAt: new Date("2026-11-30T04:05:00.000Z"),
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT time-actor guard without a time-implies-actor CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_restaurant_memory_decision_time_actor_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.restaurant_memories[\s\S]*enforce_restaurant_memory_decision_time_actor_evidence/
  );
  assert.match(migration, /Restaurant memory decision actor is required/);
  assert.match(
    migration,
    /new\.corrected_at is not null and new\.corrected_by is null/
  );
  // No table-level time-implies-actor CHECK — tip stays INSERT-only so
  // anonymization UPDATEs that clear corrected_by remain allowed.
  assert.doesNotMatch(migration, /before update on public\.restaurant_memories/i);
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+corrected_by\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,160}corrected_at\s+is\s+not\s+null[\s\S]{0,80}corrected_by\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.update_restaurant_memory/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_restaurant_memory_decision_time_actor_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_corrected_by/);
  // Hosted writer stamps actor and time together via UPDATE; columns stay nullable.
  assert.match(foundationMigration, /corrected_by = auth\.uid\(\), corrected_at = now\(\)/);
  assert.match(foundationMigration, /corrected_by uuid references auth\.users\(id\) on delete set null/);
  assert.match(foundationMigration, /corrected_at timestamptz,/);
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
  assert.match(pgTap, /Restaurant memory decision actor is required/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /cannot mint corrected_at without corrected_by on active/);
  assert.match(pgTap, /cannot mint corrected_at without corrected_by on corrected/);
  assert.match(pgTap, /cannot mint corrected_at without corrected_by on dismissed/);
  assert.match(pgTap, /without correction times remains allowed/);
  assert.match(
    pgTap,
    /tip coexistence: companion actor⇒time tip rejects corrected_by without corrected_at/
  );
  assert.match(pgTap, /Restaurant memory correction time is required/);
  assert.match(pgTap, /clear corrected_by while preserving corrected_at/);
  assert.match(pgTap, /update_restaurant_memory/);
});
