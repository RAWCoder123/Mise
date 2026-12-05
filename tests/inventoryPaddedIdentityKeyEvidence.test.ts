import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { inventoryEventRejectionFromRpcError } from "../services/domain/inventoryEventTransport";
import {
  acceptInventoryEvent,
  type InventoryEventInput
} from "../services/domain/inventoryLedger";
import {
  validateClientEventIdEvidence,
  validateIdempotencyKeyEvidence
} from "../services/domain/inventoryIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261130120000_inventory_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/inventory_padded_identity_key_evidence.test.sql",
  "utf8"
);
const transport = readFileSync("services/domain/inventoryEventTransport.ts", "utf8");
const ledger = readFileSync("services/domain/inventoryLedger.ts", "utf8");
const evidence = readFileSync(
  "services/domain/inventoryIdentityKeyEvidence.ts",
  "utf8"
);

function input(overrides: Partial<InventoryEventInput> = {}): InventoryEventInput {
  return {
    restaurantId: "rest-padded-identity-1",
    inventoryItemId: "item-padded-identity-1",
    eventType: "adjustment",
    quantity: 1,
    canonicalUnit: "g",
    effectiveAt: "2026-11-30T12:00:00.000Z",
    source: "operator_adjustment",
    sourceReference: null,
    reasonCode: null,
    clientEventId: "device-padded-identity-1",
    idempotencyKey: "adjustment:padded-identity:1",
    supersedesEventId: null,
    metadata: {},
    ...overrides
  };
}

function decide(candidate: InventoryEventInput) {
  return acceptInventoryEvent({
    existingEvents: [],
    candidate,
    authority: {
      id: "evt-padded-identity-1",
      actorUserId: "user-manager-1",
      recordedAt: "2026-11-30T12:00:01.000Z"
    }
  });
}

test("validateClientEventIdEvidence rejects padded client event ids", () => {
  assert.equal(
    validateClientEventIdEvidence({ clientEventId: "device-ok" }),
    null
  );
  assert.equal(
    validateClientEventIdEvidence({ clientEventId: "  device-ok  " }),
    "invalid_client_event_id_shape"
  );
  assert.equal(
    validateClientEventIdEvidence({ clientEventId: "\tdevice-ok\n" }),
    "invalid_client_event_id_shape"
  );
});

test("validateIdempotencyKeyEvidence rejects padded idempotency keys", () => {
  assert.equal(
    validateIdempotencyKeyEvidence({ idempotencyKey: "adjustment:ok:1" }),
    null
  );
  assert.equal(
    validateIdempotencyKeyEvidence({ idempotencyKey: "  adjustment:ok:1  " }),
    "invalid_idempotency_key_shape"
  );
});

test("rejects padded identity keys before accept", () => {
  assert.equal(
    (
      decide(
        input({
          clientEventId: "  device-padded-client  ",
          idempotencyKey: "adjustment:padded-identity:client"
        })
      ) as { reason: string }
    ).reason,
    "invalid_client_event_id_shape"
  );
  assert.equal(
    (
      decide(
        input({
          clientEventId: "device-padded-idem",
          idempotencyKey: "  adjustment:padded-identity:idem  "
        })
      ) as { reason: string }
    ).reason,
    "invalid_idempotency_key_shape"
  );
});

test("accepts trimmed identity keys", () => {
  const accepted = decide(
    input({
      clientEventId: "device-padded-ok",
      idempotencyKey: "adjustment:padded-identity:ok"
    })
  );
  assert.equal(accepted.status, "accepted");
});

test("blank identity keys still settle as missing_idempotency", () => {
  assert.equal(
    (
      decide(
        input({
          clientEventId: "   ",
          idempotencyKey: "adjustment:padded-identity:blank-client"
        })
      ) as { reason: string }
    ).reason,
    "missing_idempotency"
  );
  assert.equal(
    (
      decide(
        input({
          clientEventId: "device-padded-blank-idem",
          idempotencyKey: "   "
        })
      ) as { reason: string }
    ).reason,
    "missing_idempotency"
  );
});

test("transport maps hosted padded identity key rejection messages", () => {
  assert.equal(
    (
      inventoryEventRejectionFromRpcError({
        code: "22023",
        message: "Inventory event client event id must be non-blank and unpadded"
      }) as { reason: string }
    ).reason,
    "invalid_client_event_id_shape"
  );
  assert.equal(
    (
      inventoryEventRejectionFromRpcError({
        code: "22023",
        message: "Inventory event idempotency key must be non-blank and unpadded"
      }) as { reason: string }
    ).reason,
    "invalid_idempotency_key_shape"
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_inventory_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.inventory_events[\s\S]*enforce_inventory_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Inventory event client event id must be non-blank and unpadded/
  );
  assert.match(
    migration,
    /Inventory event idempotency key must be non-blank and unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(migration, /create or replace function public\.record_inventory_event/i);
  assert.match(
    migration,
    /revoke all on function private\.enforce_inventory_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(ledger, /validateClientEventIdEvidence/);
  assert.match(ledger, /validateIdempotencyKeyEvidence/);
  assert.match(evidence, /invalid_client_event_id_shape/);
  assert.match(evidence, /invalid_idempotency_key_shape/);
  assert.match(transport, /client event id must be non-blank and unpadded/);
  assert.match(transport, /idempotency key must be non-blank and unpadded/);
  assert.match(transport, /invalid_client_event_id_shape/);
  assert.match(transport, /invalid_idempotency_key_shape/);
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
  assert.match(pgTap, /Inventory event client event id must be non-blank and unpadded/);
  assert.match(pgTap, /Inventory event idempotency key must be non-blank and unpadded/);
  assert.match(pgTap, /padded client_event_id/);
  assert.match(pgTap, /padded idempotency_key/);
  assert.match(pgTap, /tab\/newline-padded client_event_id/);
  assert.match(pgTap, /RPC padded identity keys still trim/);
  assert.match(pgTap, /trimmed identity keys/);
});
