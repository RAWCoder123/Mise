import assert from "node:assert/strict";
import test from "node:test";

import {
  acceptInventoryEvent,
  fractionalScale,
  projectInventoryEvents,
  type InventoryEvent,
  type InventoryEventInput
} from "../services/domain/inventoryLedger";
import {
  INVENTORY_EVENT_CLIENT_EVENT_ID_MAX_CHARACTERS,
  INVENTORY_EVENT_IDEMPOTENCY_KEY_MAX_CHARACTERS,
  INVENTORY_EVENT_SOURCE_MAX_CHARACTERS
} from "../services/domain/securityLimits";

function input(overrides: Partial<InventoryEventInput> = {}): InventoryEventInput {
  return {
    restaurantId: "restaurant-a",
    inventoryItemId: "chicken",
    eventType: "receipt",
    quantity: 1000,
    canonicalUnit: "g",
    effectiveAt: "2026-07-26T10:00:00.000Z",
    source: "operator_receipt",
    sourceReference: "delivery-1",
    reasonCode: null,
    clientEventId: "device-event-1",
    idempotencyKey: "operator_receipt:delivery-1:chicken",
    supersedesEventId: null,
    metadata: {},
    ...overrides
  };
}

function accepted(
  existingEvents: readonly InventoryEvent[],
  candidate: InventoryEventInput,
  id: string
) {
  const result = acceptInventoryEvent({
    existingEvents,
    candidate,
    authority: {
      id,
      actorUserId: "manager-1",
      recordedAt: "2026-07-26T10:01:00.000Z"
    }
  });
  assert.equal(result.status, "accepted");
  if (result.status !== "accepted") throw new Error("Expected accepted event");
  return result.event;
}

test("accepts an event once and deduplicates an identical offline replay", () => {
  const first = accepted([], input(), "event-1");
  const replay = acceptInventoryEvent({
    existingEvents: [first],
    candidate: input(),
    authority: {
      id: "event-2",
      actorUserId: "manager-1",
      recordedAt: "2026-07-26T10:02:00.000Z"
    }
  });
  assert.equal(replay.status, "duplicate");
  if (replay.status === "duplicate") assert.equal(replay.event.id, "event-1");
});

test("surfaces an idempotency conflict instead of overwriting the first event", () => {
  const first = accepted([], input(), "event-1");
  const conflict = acceptInventoryEvent({
    existingEvents: [first],
    candidate: input({ quantity: 2000 }),
    authority: {
      id: "event-2",
      actorUserId: "manager-1",
      recordedAt: "2026-07-26T10:02:00.000Z"
    }
  });
  assert.equal(conflict.status, "conflict");
});

test("rejects count events that are not sourced from session approval", () => {
  const rejected = acceptInventoryEvent({
    existingEvents: [],
    candidate: input({
      eventType: "count",
      quantity: 2000,
      source: "operator_count",
      clientEventId: "count-bypass-1",
      idempotencyKey: "count-bypass-1"
    }),
    authority: {
      id: "event-bypass",
      actorUserId: "manager-1",
      recordedAt: "2026-07-26T10:01:00.000Z"
    }
  });
  assert.deepEqual(rejected, { status: "rejected", reason: "count_requires_session" });

  const acceptedSessionCount = accepted(
    [],
    input({
      eventType: "count",
      quantity: 2000,
      source: "approve_count_session",
      clientEventId: "count-session-1",
      idempotencyKey: "count-session-1"
    }),
    "event-session"
  );
  assert.equal(acceptedSessionCount.source, "approve_count_session");
});

test("requires corrections to supersede a same-tenant, same-item event once", () => {
  const receipt = accepted([], input(), "event-1");
  const correction = accepted(
    [receipt],
    input({
      eventType: "correction",
      quantity: -100,
      source: "operator_correction",
      reasonCode: "receipt_correction",
      clientEventId: "device-event-2",
      idempotencyKey: "correction:event-1",
      supersedesEventId: "event-1",
      metadata: { note: "Fix receiving error" }
    }),
    "event-2"
  );
  const secondCorrection = acceptInventoryEvent({
    existingEvents: [receipt, correction],
    candidate: input({
      eventType: "correction",
      quantity: -50,
      source: "operator_correction",
      reasonCode: "receipt_correction",
      clientEventId: "device-event-3",
      idempotencyKey: "correction:event-1:again",
      supersedesEventId: "event-1",
      metadata: { note: "Duplicate correction attempt" }
    }),
    authority: {
      id: "event-3",
      actorUserId: "manager-1",
      recordedAt: "2026-07-26T10:03:00.000Z"
    }
  });
  assert.equal(secondCorrection.status, "conflict");
});

test("rejects zero-quantity movements while allowing zero counts, stockouts, and transfers", () => {
  const authority = {
    id: "event-zero",
    actorUserId: "manager-1",
    recordedAt: "2026-07-26T10:01:00.000Z"
  };

  for (const eventType of ["receipt", "waste", "usage", "adjustment", "correction"] as const) {
    const result = acceptInventoryEvent({
      existingEvents: [],
      candidate: input({
        eventType,
        quantity: 0,
        // Soft-seq recon: operator_* sources must match event_type, and
        // corrections must use the production write-path label, or earlier
        // guards reject before the zero-quantity check under test.
        source: `operator_${eventType}`,
        clientEventId: `zero-${eventType}`,
        idempotencyKey: `zero-${eventType}`
      }),
      authority
    });
    assert.equal(result.status, "rejected", eventType);
    assert.equal(
      "reason" in result ? result.reason : null,
      "zero_quantity_not_allowed",
      eventType
    );
  }

  const zeroCount = acceptInventoryEvent({
    existingEvents: [],
    candidate: input({
      eventType: "count",
      quantity: 0,
      source: "approve_count_session",
      clientEventId: "zero-count",
      idempotencyKey: "zero-count"
    }),
    authority
  });
  assert.equal(zeroCount.status, "accepted");

  const stockout = acceptInventoryEvent({
    existingEvents: [],
    candidate: input({
      eventType: "stockout",
      quantity: 0,
      // Soft-seq recon: operator_* source must match stockout event type.
      source: "operator_stockout",
      // Soft-seq: stockout reason allowlist requires an exact taxonomy code.
      reasonCode: "under_ordered",
      clientEventId: "zero-stockout",
      idempotencyKey: "zero-stockout"
    }),
    authority
  });
  assert.equal(stockout.status, "accepted");

  // Station transfers intentionally leave restaurant on-hand unchanged.
  // Distinct UUID from/to location ids are required station provenance.
  const transfer = acceptInventoryEvent({
    existingEvents: [],
    candidate: input({
      eventType: "transfer",
      quantity: 0,
      clientEventId: "zero-transfer",
      idempotencyKey: "zero-transfer",
      source: "transfer_inventory",
      // Soft-seq recon: tip transfer-reason allowlist requires station_transfer.
      reasonCode: "station_transfer",
      metadata: {
        from_storage_location_id: "a2222222-2222-4222-8222-222222222221",
        to_storage_location_id: "a3333333-3333-4333-8333-333333333331",
        quantity_moved: 2
      }
    }),
    authority
  });
  assert.equal(transfer.status, "accepted");
});

test("rejects future-dated receipts, waste, usage, adjustments, and stockouts", () => {
  const recordedAt = "2026-07-26T10:01:00.000Z";
  const futureAt = "2026-07-26T12:00:00.000Z";
  const authority = {
    id: "event-future",
    actorUserId: "manager-1",
    recordedAt
  };

  for (const eventType of [
    "receipt",
    "waste",
    "usage",
    "adjustment",
    "transfer",
    "stockout",
    "correction"
  ] as const) {
    const result = acceptInventoryEvent({
      existingEvents: [],
      candidate: input({
        eventType,
        quantity: eventType === "stockout" || eventType === "transfer" ? 0 : 100,
        effectiveAt: futureAt,
        clientEventId: `future-${eventType}`,
        idempotencyKey: `future-${eventType}`,
        // Receipts/corrections/transfers/waste/stockout/usage/adjustment must use
        // production write-path labels or the allowlists reject before the clock
        // guard under test.
        source:
          eventType === "transfer"
            ? "transfer_inventory"
            : eventType === "receipt"
              ? "operator_receipt"
              : eventType === "correction"
                ? "operator_correction"
                : eventType === "waste"
                  ? "operator_waste"
                  : eventType === "stockout"
                    ? "operator_stockout"
                    : eventType === "usage"
                      ? "operator_usage"
                      : eventType === "adjustment"
                        ? "operator_adjustment"
                        : "receiving",
        reasonCode: eventType === "transfer" ? "transfer" : null
      }),
      authority
    });
    assert.equal(result.status, "rejected", eventType);
    assert.equal("reason" in result ? result.reason : null, "future_dated_event", eventType);
  }

  const withinSkew = acceptInventoryEvent({
    existingEvents: [],
    candidate: input({
      eventType: "receipt",
      effectiveAt: "2026-07-26T10:02:30.000Z",
      clientEventId: "skew-receipt",
      idempotencyKey: "skew-receipt"
    }),
    authority
  });
  assert.equal(withinSkew.status, "accepted");
});

test("rejects inventory events effective more than 90 days before the accept clock", () => {
  const recordedAt = "2026-09-03T12:00:00.000Z";
  const authority = {
    id: "event-far-past",
    actorUserId: "manager-1",
    recordedAt
  };
  const tooOldAt = "2026-06-04T11:59:59.000Z"; // 91 days earlier
  for (const eventType of [
    "receipt",
    "waste",
    "usage",
    "adjustment",
    "transfer",
    "stockout",
    "count",
    "correction"
  ] as const) {
    const result = acceptInventoryEvent({
      existingEvents: [],
      candidate: input({
        eventType,
        quantity: eventType === "stockout" || eventType === "transfer" ? 0 : 100,
        effectiveAt: tooOldAt,
        // Counts require session provenance before far-past can be evaluated.
        // Receipts/corrections/transfers/waste/stockout/usage/adjustment must use
        // production write-path labels or the allowlists reject before the
        // far-past guard under test.
        source:
          eventType === "count"
            ? "approve_count_session"
            : eventType === "transfer"
              ? "transfer_inventory"
              : eventType === "receipt"
                ? "operator_receipt"
                : eventType === "correction"
                  ? "operator_correction"
                  : eventType === "waste"
                    ? "operator_waste"
                    : eventType === "stockout"
                      ? "operator_stockout"
                      : eventType === "usage"
                        ? "operator_usage"
                        : eventType === "adjustment"
                          ? "operator_adjustment"
                          : "receiving",
        clientEventId: `far-past-${eventType}`,
        idempotencyKey: `far-past-${eventType}`
      }),
      authority
    });
    assert.equal(result.status, "rejected", eventType);
    assert.equal("reason" in result ? result.reason : null, "effective_at_too_old", eventType);
  }

  const withinLookback = acceptInventoryEvent({
    existingEvents: [],
    candidate: input({
      eventType: "receipt",
      effectiveAt: "2026-06-05T12:00:00.000Z", // exactly 90 days earlier
      clientEventId: "lookback-edge-receipt",
      idempotencyKey: "lookback-edge-receipt"
    }),
    authority
  });
  assert.equal(withinLookback.status, "accepted");
});

test("rejects quantities whose magnitude exceeds the shared ledger ceiling", () => {
  const oversizedReceipt = acceptInventoryEvent({
    existingEvents: [],
    candidate: input({ quantity: 1_000_001 }),
    authority: {
      id: "event-oversized-qty",
      actorUserId: "manager-1",
      recordedAt: "2026-07-26T10:01:00.000Z"
    }
  });
  assert.deepEqual(oversizedReceipt, {
    status: "rejected",
    reason: "quantity_too_large"
  });

  const oversizedCorrection = acceptInventoryEvent({
    existingEvents: [],
    candidate: input({
      eventType: "correction",
      quantity: -1_000_001,
      source: "operator_correction",
      clientEventId: "device-event-oversized-correction",
      idempotencyKey: "correction:oversized",
      supersedesEventId: null
    }),
    authority: {
      id: "event-oversized-correction",
      actorUserId: "manager-1",
      recordedAt: "2026-07-26T10:01:00.000Z"
    }
  });
  assert.deepEqual(oversizedCorrection, {
    status: "rejected",
    reason: "quantity_too_large"
  });
});

test("rejects oversized ledger identity fields without truncating them", () => {
  const authority = {
    id: "event-reject",
    actorUserId: "manager-1",
    recordedAt: "2026-07-26T10:01:00.000Z"
  };

  assert.deepEqual(
    acceptInventoryEvent({
      existingEvents: [],
      candidate: input({ source: "s".repeat(INVENTORY_EVENT_SOURCE_MAX_CHARACTERS + 1) }),
      authority
    }),
    { status: "rejected", reason: "source_too_long" }
  );
  assert.deepEqual(
    acceptInventoryEvent({
      existingEvents: [],
      candidate: input({
        clientEventId: "c".repeat(INVENTORY_EVENT_CLIENT_EVENT_ID_MAX_CHARACTERS + 1),
        idempotencyKey: "idem-client-oversized"
      }),
      authority
    }),
    { status: "rejected", reason: "client_event_id_too_long" }
  );
  assert.deepEqual(
    acceptInventoryEvent({
      existingEvents: [],
      candidate: input({
        clientEventId: "idem-key-oversized-client",
        idempotencyKey: "i".repeat(INVENTORY_EVENT_IDEMPOTENCY_KEY_MAX_CHARACTERS + 1)
      }),
      authority
    }),
    { status: "rejected", reason: "idempotency_key_too_long" }
  );

  // Soft-seq recon with tip adjustment-source allowlist: every event-type source
  // allowlist is now closed, so prove max-length identity on clientEventId /
  // idempotencyKey under an allowlisted operator_adjustment source. Source max
  // length remains covered by the reject-oversized path above (MAX+1).
  const boundary = accepted(
    [],
    input({
      eventType: "adjustment",
      source: "operator_adjustment",
      clientEventId: "c".repeat(INVENTORY_EVENT_CLIENT_EVENT_ID_MAX_CHARACTERS),
      idempotencyKey: "i".repeat(INVENTORY_EVENT_IDEMPOTENCY_KEY_MAX_CHARACTERS)
    }),
    "event-boundary"
  );
  assert.equal(boundary.source, "operator_adjustment");
  assert.equal(boundary.clientEventId.length, INVENTORY_EVENT_CLIENT_EVENT_ID_MAX_CHARACTERS);
  assert.equal(boundary.idempotencyKey.length, INVENTORY_EVENT_IDEMPOTENCY_KEY_MAX_CHARACTERS);
});

test("projects counts, receipts, usage, waste, and corrections in server sequence", () => {
  const count = accepted(
    [],
    input({
      eventType: "count",
      quantity: 2000,
      source: "approve_count_session",
      clientEventId: "count-1",
      idempotencyKey: "count-1"
    }),
    "event-1"
  );
  const receipt = accepted(
    [count],
    input({ clientEventId: "receipt-1", idempotencyKey: "receipt-1" }),
    "event-2"
  );
  const usage = accepted(
    [count, receipt],
    input({
      eventType: "usage",
      quantity: 400,
      // Soft-seq recon: operator_* source must match usage event type.
      source: "operator_usage",
      clientEventId: "usage-1",
      idempotencyKey: "usage-1"
    }),
    "event-3"
  );
  const correction = accepted(
    [count, receipt, usage],
    input({
      eventType: "correction",
      quantity: -100,
      source: "operator_correction",
      reasonCode: "receipt_correction",
      clientEventId: "correction-1",
      idempotencyKey: "correction-1",
      supersedesEventId: "event-2",
      metadata: { note: "Adjust overstated receipt" }
    }),
    "event-4"
  );
  assert.deepEqual(projectInventoryEvents("restaurant-a", "chicken", [
    correction,
    usage,
    count,
    receipt
  ]), {
    restaurantId: "restaurant-a",
    inventoryItemId: "chicken",
    canonicalUnit: "g",
    quantity: 2500,
    lastSequence: 4,
    conflicts: []
  });
});

test("fractionalScale returns 0 for integers", () => {
  assert.equal(fractionalScale(0), 0);
  assert.equal(fractionalScale(1), 0);
  assert.equal(fractionalScale(1000), 0);
  assert.equal(fractionalScale(-42), 0);
});

test("fractionalScale counts decimal places correctly", () => {
  assert.equal(fractionalScale(0.5), 1);
  assert.equal(fractionalScale(0.035274), 6);
  assert.equal(fractionalScale(1.123456), 6);
  assert.equal(fractionalScale(1.1234567), 7);
  assert.equal(fractionalScale(1e-7), 7);
});

test("accepts quantity with exactly 6 decimal places", () => {
  const result = acceptInventoryEvent({
    existingEvents: [],
    candidate: input({ quantity: 0.035274 }),
    authority: { id: "event-1", actorUserId: "user-1", recordedAt: "2026-07-26T10:00:00.000Z" }
  });
  assert.equal(result.status, "accepted");
});

test("rejects quantity with more than 6 decimal places", () => {
  const result = acceptInventoryEvent({
    existingEvents: [],
    candidate: input({ quantity: 0.1234567 }),
    authority: { id: "event-1", actorUserId: "user-1", recordedAt: "2026-07-26T10:00:00.000Z" }
  });
  assert.equal(result.status, "rejected");
  assert.equal((result as { status: "rejected"; reason: string }).reason, "invalid_quantity_scale");
});

test("rejects signed quantity with more than 6 decimal places", () => {
  const result = acceptInventoryEvent({
    existingEvents: [],
    candidate: input({
      eventType: "adjustment",
      quantity: -1.0000001,
      // Soft-seq recon: operator_* source must match adjustment event type.
      source: "operator_adjustment"
    }),
    authority: { id: "event-1", actorUserId: "user-1", recordedAt: "2026-07-26T10:00:00.000Z" }
  });
  assert.equal(result.status, "rejected");
  assert.equal((result as { status: "rejected"; reason: string }).reason, "invalid_quantity_scale");
});
