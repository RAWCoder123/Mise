import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  deliveryClientIdForOrder,
  resolveSupplierDeliveryClientId
} from "../services/domain/supplierDelivery";
import {
  validateClientDeliveryIdEvidence,
  validateSupplierDeliveryIdempotencyKeyEvidence
} from "../services/domain/supplierDeliveryIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261130150000_supplier_delivery_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/supplier_delivery_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync("services/domain/supplierDelivery.ts", "utf8");
const application = readFileSync("services/application/deliveries.ts", "utf8");
const evidence = readFileSync(
  "services/domain/supplierDeliveryIdentityKeyEvidence.ts",
  "utf8"
);

test("validateClientDeliveryIdEvidence rejects padded client delivery ids", () => {
  assert.equal(
    validateClientDeliveryIdEvidence({ clientDeliveryId: "client-delivery-ok" }),
    null
  );
  assert.equal(
    validateClientDeliveryIdEvidence({ clientDeliveryId: "  client-delivery-ok  " }),
    "invalid_client_delivery_id_shape"
  );
  assert.equal(
    validateClientDeliveryIdEvidence({ clientDeliveryId: "\tclient-delivery-ok\n" }),
    "invalid_client_delivery_id_shape"
  );
});

test("validateSupplierDeliveryIdempotencyKeyEvidence rejects padded keys", () => {
  assert.equal(
    validateSupplierDeliveryIdempotencyKeyEvidence({
      idempotencyKey: "supplier_delivery:client-ok"
    }),
    null
  );
  assert.equal(
    validateSupplierDeliveryIdempotencyKeyEvidence({
      idempotencyKey: "  supplier_delivery:client-ok  "
    }),
    "invalid_idempotency_key_shape"
  );
});

test("resolveSupplierDeliveryClientId rejects padded explicit ids", () => {
  assert.throws(
    () =>
      resolveSupplierDeliveryClientId({
        orderId: "order-1",
        receivedAt: "2026-11-30T15:00:00.000Z",
        clientDeliveryId: "  client-padded-1  "
      }),
    /client delivery id must be non-blank and unpadded/i
  );
});

test("resolveSupplierDeliveryClientId accepts trimmed explicit ids", () => {
  assert.equal(
    resolveSupplierDeliveryClientId({
      orderId: "order-1",
      receivedAt: "2026-11-30T15:00:00.000Z",
      clientDeliveryId: "client-padded-ok"
    }),
    "client-padded-ok"
  );
});

test("resolveSupplierDeliveryClientId falls back for blank or missing ids", () => {
  const receivedAt = "2026-11-30T15:00:00.000Z";
  assert.equal(
    resolveSupplierDeliveryClientId({
      orderId: "order-1",
      receivedAt,
      clientDeliveryId: "   "
    }),
    deliveryClientIdForOrder("order-1", receivedAt)
  );
  assert.equal(
    resolveSupplierDeliveryClientId({
      orderId: "order-1",
      receivedAt
    }),
    deliveryClientIdForOrder("order-1", receivedAt)
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_supplier_delivery_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.supplier_deliveries[\s\S]*enforce_supplier_delivery_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Supplier delivery client delivery id must be non-blank and unpadded/
  );
  assert.match(
    migration,
    /Supplier delivery idempotency key must be non-blank and unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function public\.record_supplier_delivery/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_supplier_delivery_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateClientDeliveryIdEvidence/);
  assert.match(domain, /resolveSupplierDeliveryClientId/);
  assert.match(application, /resolveSupplierDeliveryClientId/);
  assert.match(evidence, /invalid_client_delivery_id_shape/);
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
  assert.equal(planned, 10);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(
    pgTap,
    /Supplier delivery client delivery id must be non-blank and unpadded/
  );
  assert.match(
    pgTap,
    /Supplier delivery idempotency key must be non-blank and unpadded/
  );
  assert.match(pgTap, /padded client_delivery_id/);
  assert.match(pgTap, /padded idempotency_key/);
  assert.match(pgTap, /tab\/newline-padded client_delivery_id/);
  assert.match(pgTap, /RPC padded identity keys still trim/);
  assert.match(pgTap, /trimmed identity keys/);
});
