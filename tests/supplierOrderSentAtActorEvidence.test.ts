import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateSupplierOrderSentAtActorEvidence } from "../services/domain/supplierOrderSentAtActorEvidence";

const migrationPath =
  "supabase/migrations/20261130030000_supplier_order_sent_at_actor_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/supplier_order_sent_at_actor_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/supplierOrderSentAtActorEvidence.ts",
  "utf8"
);
const gmailMigration = readFileSync(
  "supabase/migrations/20260719062148_gmail_backend_oauth_delivery.sql",
  "utf8"
);

test("validateSupplierOrderSentAtActorEvidence rejects times without matching actors", () => {
  assert.equal(
    validateSupplierOrderSentAtActorEvidence({
      sentByUserId: null,
      sentAt: "2026-11-30T02:00:00.000Z",
    }),
    "missing_sent_by_user_id"
  );
  assert.equal(
    validateSupplierOrderSentAtActorEvidence({
      sentByUserId: "   ",
      sentAt: "2026-11-30T02:00:00.000Z",
    }),
    "missing_sent_by_user_id"
  );
  assert.equal(
    validateSupplierOrderSentAtActorEvidence({
      sentByUserId: undefined,
      sentAt: new Date("2026-11-30T02:00:00.000Z"),
    }),
    "missing_sent_by_user_id"
  );
  assert.equal(
    validateSupplierOrderSentAtActorEvidence({
      sentByUserId: "",
      sentAt: "2026-11-30T02:00:00.000Z",
    }),
    "missing_sent_by_user_id"
  );
});

test("validateSupplierOrderSentAtActorEvidence accepts null times and stamped pairs", () => {
  assert.equal(validateSupplierOrderSentAtActorEvidence({}), null);
  assert.equal(
    validateSupplierOrderSentAtActorEvidence({
      sentByUserId: null,
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateSupplierOrderSentAtActorEvidence({
      sentByUserId: "user-manager-1",
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateSupplierOrderSentAtActorEvidence({
      sentByUserId: "user-manager-1",
      sentAt: "2026-11-30T02:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateSupplierOrderSentAtActorEvidence({
      sentByUserId: "user-manager-1",
      sentAt: new Date("2026-11-30T02:05:00.000Z"),
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT time-actor guard without a time-implies-actor CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_supplier_order_sent_at_actor_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.supplier_orders[\s\S]*enforce_supplier_order_sent_at_actor_evidence/
  );
  assert.match(migration, /Supplier order sender is required/);
  assert.match(
    migration,
    /new\.sent_at is not null and new\.sent_by_user_id is null/
  );
  // No table-level time-implies-actor CHECK — tip stays INSERT-only so
  // mark-sent UPDATEs that stamp actor+time together remain orthogonal.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+sent_by_user_id\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,160}sent_at\s+is\s+not\s+null[\s\S]{0,80}sent_by_user_id\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.\w*supplier_order/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_supplier_order_sent_at_actor_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_sent_by_user_id/);
  assert.match(
    gmailMigration,
    /alter table public\.supplier_orders[\s\S]*add column if not exists sent_by_user_id uuid;/
  );
  assert.match(
    gmailMigration,
    /alter table public\.supplier_orders[\s\S]*add column if not exists sent_at timestamptz,/
  );
});

test("pgTAP plan equals assertion call sites and covers time-without-actor plus draft/UPDATE inserts", () => {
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
  assert.match(pgTap, /Supplier order sender is required/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /cannot mint sent_at without sent_by_user_id on draft/);
  assert.match(pgTap, /cannot mint sent_at without sent_by_user_id on sent/);
  assert.match(pgTap, /open draft without sent_at/);
  assert.match(pgTap, /matching actor and time remains allowed on completed/);
});
