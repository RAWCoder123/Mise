import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertSupplierOrderConfirmationIdempotencyKey,
  validateSupplierOrderConfirmationIdempotencyKeyEvidence
} from "../services/domain/supplierOrderConfirmationIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261130200000_supplier_confirmation_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/supplier_confirmation_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/supplierOrderConfirmationIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

test("validateSupplierOrderConfirmationIdempotencyKeyEvidence rejects padded keys", () => {
  assert.equal(
    validateSupplierOrderConfirmationIdempotencyKeyEvidence({
      idempotencyKey: "supplier-confirmation-client-ok"
    }),
    null
  );
  assert.equal(
    validateSupplierOrderConfirmationIdempotencyKeyEvidence({
      idempotencyKey: "  supplier-confirmation-client-ok  "
    }),
    "invalid_idempotency_key_shape"
  );
  assert.equal(
    validateSupplierOrderConfirmationIdempotencyKeyEvidence({
      idempotencyKey: "\tsupplier-confirmation-client-ok\n"
    }),
    "invalid_idempotency_key_shape"
  );
});

test("assertSupplierOrderConfirmationIdempotencyKey rejects padded keys", () => {
  assert.throws(
    () =>
      assertSupplierOrderConfirmationIdempotencyKey(
        "  supplier-confirmation-padded-1  "
      ),
    /idempotency key must be non-blank and unpadded/i
  );
});

test("assertSupplierOrderConfirmationIdempotencyKey rejects tab/newline-padded keys", () => {
  assert.throws(
    () =>
      assertSupplierOrderConfirmationIdempotencyKey(
        "\tsupplier-confirmation-padded-tab-1\n"
      ),
    /idempotency key must be non-blank and unpadded/i
  );
});

test("assertSupplierOrderConfirmationIdempotencyKey accepts trimmed keys", () => {
  assert.equal(
    assertSupplierOrderConfirmationIdempotencyKey(
      "supplier-confirmation-client-ok"
    ),
    "supplier-confirmation-client-ok"
  );
});

test("assertSupplierOrderConfirmationIdempotencyKey still rejects blank/whitespace keys", () => {
  assert.throws(
    () => assertSupplierOrderConfirmationIdempotencyKey("   "),
    /require an idempotency key/i
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_supplier_confirmation_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.supplier_order_confirmations[\s\S]*enforce_supplier_confirmation_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Supplier confirmation idempotency key must be non-blank and unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function public\.service_record_supplier_confirmation/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_record_supplier_confirmation/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_supplier_confirmation_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(
    domain,
    /validateSupplierOrderConfirmationIdempotencyKeyEvidence/
  );
  assert.match(evidence, /invalid_idempotency_key_shape/);
});

test("pgTAP plan equals assertion call sites and covers forged plus legitimate paths", () => {
  const planMatch = /select plan\((\d+)\);/.exec(pgTap);
  assert.ok(planMatch);
  const planned = Number(planMatch?.[1]);
  const assertionSites = (
    pgTap.match(/^select (?:is|isnt|ok|matches|has_function)\(/gm) ?? []
  ).length;
  assert.equal(
    planned,
    assertionSites,
    "plan must be derived from assertion call sites, never from a passing run"
  );
  assert.equal(planned, 8);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(
    pgTap,
    /Supplier confirmation idempotency key must be non-blank and unpadded/
  );
  assert.match(pgTap, /padded idempotency_key/);
  assert.match(pgTap, /tab\/newline-padded idempotency_key/);
  assert.match(pgTap, /trimmed identity keys/);
  assert.match(pgTap, /padded twin of an existing trimmed key/);
});
