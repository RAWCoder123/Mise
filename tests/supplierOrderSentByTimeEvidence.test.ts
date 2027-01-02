import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateSupplierOrderSentByTimeEvidence } from "../services/domain/supplierOrderSentByTimeEvidence";

const migrationPath =
  "supabase/migrations/20261211730000_supplier_order_sent_by_time_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/supplier_order_sent_by_time_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/supplierOrderSentByTimeEvidence.ts",
  "utf8"
);
const gmailMigration = readFileSync(
  "supabase/migrations/20260719062148_gmail_backend_oauth_delivery.sql",
  "utf8"
);

test("validateSupplierOrderSentByTimeEvidence rejects actors without matching times", () => {
  assert.equal(
    validateSupplierOrderSentByTimeEvidence({
      sentByUserId: "user-manager-1",
      sentAt: null,
    }),
    "missing_sent_at"
  );
  assert.equal(
    validateSupplierOrderSentByTimeEvidence({
      sentByUserId: "user-manager-1",
      sentAt: "   ",
    }),
    "missing_sent_at"
  );
  assert.equal(
    validateSupplierOrderSentByTimeEvidence({
      sentByUserId: "user-manager-1",
      sentAt: undefined,
    }),
    "missing_sent_at"
  );
  assert.equal(
    validateSupplierOrderSentByTimeEvidence({
      sentByUserId: "user-manager-1",
      sentAt: "",
    }),
    "missing_sent_at"
  );
});

test("validateSupplierOrderSentByTimeEvidence accepts null actors and stamped pairs", () => {
  assert.equal(validateSupplierOrderSentByTimeEvidence({}), null);
  assert.equal(
    validateSupplierOrderSentByTimeEvidence({
      sentByUserId: null,
      sentAt: null,
    }),
    null
  );
  assert.equal(
    validateSupplierOrderSentByTimeEvidence({
      sentByUserId: null,
      sentAt: "2026-11-30T00:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateSupplierOrderSentByTimeEvidence({
      sentByUserId: "user-manager-1",
      sentAt: "2026-11-30T00:00:00.000Z",
    }),
    null
  );
  assert.equal(
    validateSupplierOrderSentByTimeEvidence({
      sentByUserId: "user-manager-1",
      sentAt: new Date("2026-11-30T00:05:00.000Z"),
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT actor-time guard without an actor-implies-time CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_supplier_order_sent_by_time_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.supplier_orders[\s\S]*enforce_supplier_order_sent_by_time_evidence/
  );
  assert.match(migration, /Supplier order send time is required/);
  assert.match(
    migration,
    /new\.sent_by_user_id is not null and new\.sent_at is null/
  );
  // No table-level actor-implies-time CHECK — tip stays INSERT-only so
  // mark-sent UPDATEs that stamp actor+time together remain orthogonal.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+sent_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,160}sent_by_user_id\s+is\s+not\s+null[\s\S]{0,80}sent_at\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.\w*supplier_order/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_supplier_order_sent_by_time_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_sent_at/);
  assert.match(
    gmailMigration,
    /alter table public\.supplier_orders[\s\S]*add column if not exists sent_by_user_id uuid;/
  );
  assert.match(
    gmailMigration,
    /alter table public\.supplier_orders[\s\S]*add column if not exists sent_at timestamptz,/
  );
});

test("pgTAP plan equals assertion call sites and covers actor-without-time plus draft/UPDATE inserts", () => {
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
  assert.match(pgTap, /Supplier order send time is required/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /cannot mint sent_by_user_id without sent_at on draft/);
  assert.match(pgTap, /cannot mint sent_by_user_id without sent_at on sent/);
  assert.match(pgTap, /open draft without sent_by_user_id/);
  assert.match(
    pgTap,
    /tip coexistence: companion time⇒actor tip rejects sent_at without sent_by_user_id/
  );
  assert.match(pgTap, /Supplier order sender is required/);
});
