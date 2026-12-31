import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateInventoryCountSessionWorkflowTimeEvidence } from "../services/domain/inventoryCountSessionWorkflowTimeEvidence";

const migrationPath =
  "supabase/migrations/20261211690000_inventory_count_session_workflow_time_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/inventory_count_session_workflow_time_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/inventoryCountSessionWorkflowTimeEvidence.ts",
  "utf8"
);
const countSessionMigration = readFileSync(
  "supabase/migrations/20260810140000_inventory_count_sessions_ledger.sql",
  "utf8"
);

test("validateInventoryCountSessionWorkflowTimeEvidence rejects actors without matching times", () => {
  assert.equal(
    validateInventoryCountSessionWorkflowTimeEvidence({
      submittedBy: "user-manager-1",
      submittedAt: null,
    }),
    "missing_submitted_at"
  );
  assert.equal(
    validateInventoryCountSessionWorkflowTimeEvidence({
      submittedBy: "user-manager-1",
      submittedAt: "   ",
    }),
    "missing_submitted_at"
  );
  assert.equal(
    validateInventoryCountSessionWorkflowTimeEvidence({
      approvedBy: "user-manager-1",
      approvedAt: undefined,
    }),
    "missing_approved_at"
  );
  assert.equal(
    validateInventoryCountSessionWorkflowTimeEvidence({
      cancelledBy: "user-manager-1",
      cancelledAt: null,
    }),
    "missing_cancelled_at"
  );
});

test("validateInventoryCountSessionWorkflowTimeEvidence accepts null actors and stamped pairs", () => {
  assert.equal(validateInventoryCountSessionWorkflowTimeEvidence({}), null);
  assert.equal(
    validateInventoryCountSessionWorkflowTimeEvidence({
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
    validateInventoryCountSessionWorkflowTimeEvidence({
      submittedBy: null,
      submittedAt: "2026-11-29T22:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateInventoryCountSessionWorkflowTimeEvidence({
      submittedBy: "user-manager-1",
      submittedAt: "2026-11-29T22:00:00.000Z",
      approvedBy: "user-manager-1",
      approvedAt: new Date("2026-11-29T22:05:00.000Z"),
      cancelledBy: "user-manager-1",
      cancelledAt: "2026-11-29T22:10:00.000Z",
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT workflow-time guard without an actor-implies-time CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_inventory_count_session_workflow_time_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.inventory_count_sessions[\s\S]*enforce_inventory_count_session_workflow_time_evidence/
  );
  assert.match(migration, /Inventory count session submit time is required/);
  assert.match(migration, /Inventory count session approval time is required/);
  assert.match(migration, /Inventory count session cancel time is required/);
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+(submitted_at|approved_at|cancelled_at)\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}(submitted_by|approved_by|cancelled_by)[\s\S]{0,80}is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_begin_inventory_count_session/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_submit_inventory_count_session/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_approve_inventory_count_session/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_cancel_inventory_count_session/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_inventory_count_session_workflow_time_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_submitted_at/);
  assert.match(evidence, /missing_approved_at/);
  assert.match(evidence, /missing_cancelled_at/);
  assert.match(
    countSessionMigration,
    /submitted_by uuid references auth\.users\(id\) on delete set null/
  );
  assert.match(
    countSessionMigration,
    /approved_by uuid references auth\.users\(id\) on delete set null/
  );
  assert.match(
    countSessionMigration,
    /cancelled_by uuid references auth\.users\(id\) on delete set null/
  );
  assert.match(
    countSessionMigration,
    /inventory_count_sessions_submitted_consistency/
  );
  assert.match(
    countSessionMigration,
    /inventory_count_sessions_approved_consistency/
  );
  assert.match(
    countSessionMigration,
    /inventory_count_sessions_cancelled_consistency/
  );
});

test("pgTAP plan equals assertion call sites and covers actor-without-time plus anonymization", () => {
  const planMatch = /select plan\((\d+)\);/.exec(pgTap);
  assert.ok(planMatch);
  const planned = Number(planMatch![1]);
  const assertionCount = (
    pgTap.match(/^select (is|isnt|ok|matches|has_function)\(/gm) ?? []
  ).length;
  assert.equal(planned, assertionCount);
  assert.match(pgTap, /Inventory count session submit time is required/);
  assert.match(pgTap, /Inventory count session approval time is required/);
  assert.match(pgTap, /Inventory count session cancel time is required/);
  assert.match(pgTap, /null submit time probe/);
  assert.match(pgTap, /null approval time probe/);
  assert.match(pgTap, /null cancel time probe/);
  assert.match(pgTap, /attributed approved pair probe/);
  assert.match(pgTap, /attributed cancelled pair probe/);
  assert.match(pgTap, /service_begin_inventory_count_session/);
  assert.match(pgTap, /anonymization UPDATE may clear approved_by/);
  assert.match(
    migrationPath,
    /20261211690000_inventory_count_session_workflow_time_evidence/
  );
});
