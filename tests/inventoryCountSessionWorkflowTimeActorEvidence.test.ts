import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateInventoryCountSessionWorkflowTimeActorEvidence } from "../services/domain/inventoryCountSessionWorkflowTimeActorEvidence";

const migrationPath =
  "supabase/migrations/20261211700000_inventory_count_session_workflow_time_actor_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/inventory_count_session_workflow_time_actor_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/inventoryCountSessionWorkflowTimeActorEvidence.ts",
  "utf8"
);
const countSessionMigration = readFileSync(
  "supabase/migrations/20260810140000_inventory_count_sessions_ledger.sql",
  "utf8"
);

test("validateInventoryCountSessionWorkflowTimeActorEvidence rejects times without matching actors", () => {
  assert.equal(
    validateInventoryCountSessionWorkflowTimeActorEvidence({
      submittedBy: null,
      submittedAt: "2026-11-30T03:05:00.000Z",
    }),
    "missing_submitted_by"
  );
  assert.equal(
    validateInventoryCountSessionWorkflowTimeActorEvidence({
      submittedBy: "   ",
      submittedAt: "2026-11-30T03:05:00.000Z",
    }),
    "missing_submitted_by"
  );
  assert.equal(
    validateInventoryCountSessionWorkflowTimeActorEvidence({
      approvedBy: undefined,
      approvedAt: new Date("2026-11-30T03:05:00.000Z"),
    }),
    "missing_approved_by"
  );
  assert.equal(
    validateInventoryCountSessionWorkflowTimeActorEvidence({
      cancelledBy: "",
      cancelledAt: "2026-11-30T03:05:00.000Z",
    }),
    "missing_cancelled_by"
  );
});

test("validateInventoryCountSessionWorkflowTimeActorEvidence allows null times and matching pairs", () => {
  assert.equal(
    validateInventoryCountSessionWorkflowTimeActorEvidence({
      submittedBy: null,
      submittedAt: null,
      approvedBy: null,
      approvedAt: null,
      cancelledBy: null,
      cancelledAt: null,
    }),
    null
  );
  assert.equal(
    validateInventoryCountSessionWorkflowTimeActorEvidence({
      submittedBy: "user-manager-1",
      submittedAt: "2026-11-30T03:05:00.000Z",
      approvedBy: "user-manager-1",
      approvedAt: "2026-11-30T03:20:00.000Z",
      cancelledBy: "user-manager-1",
      cancelledAt: "2026-11-30T03:15:00.000Z",
    }),
    null
  );
  assert.equal(
    validateInventoryCountSessionWorkflowTimeActorEvidence({
      submittedBy: "user-manager-1",
      submittedAt: null,
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT workflow-time-actor guard without a time-implies-actor CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_inventory_count_session_workflow_time_actor_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.inventory_count_sessions/
  );
  assert.match(migration, /Inventory count session submitter is required/);
  assert.match(migration, /Inventory count session approver is required/);
  assert.match(migration, /Inventory count session canceller is required/);
  assert.match(
    migration,
    /new\.submitted_at is not null and new\.submitted_by is null/
  );
  assert.match(
    migration,
    /new\.approved_at is not null and new\.approved_by is null/
  );
  assert.match(
    migration,
    /new\.cancelled_at is not null and new\.cancelled_by is null/
  );
  assert.doesNotMatch(migration, /before update on public\.inventory_count_sessions/i);
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+submitted_by\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}submitted_at\s+is\s+not\s+null[\s\S]{0,80}submitted_by\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.\w*inventory_count_session/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_inventory_count_session_workflow_time_actor_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_submitted_by/);
  assert.match(evidence, /missing_approved_by/);
  assert.match(evidence, /missing_cancelled_by/);
  assert.match(
    countSessionMigration,
    /create table if not exists public\.inventory_count_sessions/
  );
  assert.match(
    countSessionMigration,
    /submitted_by uuid references auth\.users\(id\) on delete set null/
  );
  assert.match(countSessionMigration, /submitted_at timestamptz,/);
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
  assert.match(pgTap, /Inventory count session submitter is required/);
  assert.match(pgTap, /Inventory count session approver is required/);
  assert.match(pgTap, /Inventory count session canceller is required/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /cannot mint submitted_at without submitted_by on in_progress/);
  assert.match(pgTap, /cannot mint approved_at without approved_by on in_progress/);
  assert.match(pgTap, /cannot mint cancelled_at without cancelled_by on in_progress/);
  assert.match(pgTap, /cannot mint submitted_at without submitted_by on submitted/);
  assert.match(pgTap, /matching submit\/approve actor\/time pairs remains allowed/);
  assert.match(pgTap, /without workflow times remains allowed/);
  assert.match(pgTap, /clear approved_by while preserving approved_at/);
  assert.match(
    migrationPath,
    /20261211700000_inventory_count_session_workflow_time_actor_evidence/
  );
});
