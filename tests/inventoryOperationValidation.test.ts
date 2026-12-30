import assert from "node:assert/strict";
import test from "node:test";

import { requireInventoryOperation } from "../services/miseValidation";

/** Wall-clock fixtures must stay inside the 90-day ledger lookback. */
function recentEffectiveAt(hoursAgo = 1) {
  return new Date(Date.now() - hoursAgo * 60 * 60 * 1000).toISOString();
}

test("receiving input becomes bounded canonical ledger evidence", () => {
  // Build an offset timestamp still inside the 90-day lookback, then assert the
  // validator normalizes it to the equivalent UTC instant.
  const localMs = Date.now() - 2 * 60 * 60 * 1000;
  const local = new Date(localMs);
  const pad = (value: number) => String(value).padStart(2, "0");
  const offsetInput =
    `${local.getFullYear()}-${pad(local.getMonth() + 1)}-${pad(local.getDate())}` +
    `T${pad(local.getHours())}:${pad(local.getMinutes())}:${pad(local.getSeconds())}` +
    `${local.getTimezoneOffset() <= 0 ? "+" : "-"}` +
    `${pad(Math.floor(Math.abs(local.getTimezoneOffset()) / 60))}:` +
    `${pad(Math.abs(local.getTimezoneOffset()) % 60)}`;
  const expectedUtc = new Date(offsetInput).toISOString();
  assert.deepEqual(
    requireInventoryOperation({
      restaurantId: " restaurant-a ",
      inventoryItemId: " chicken ",
      eventType: "receipt",
      quantity: "1250",
      canonicalUnit: "g",
      effectiveAt: offsetInput,
      sourceReference: " invoice-42 ",
      reasonCode: " delivery ",
      note: " Chilled on arrival "
    }),
    {
      restaurantId: "restaurant-a",
      inventoryItemId: "chicken",
      eventType: "receipt",
      quantity: 1250,
      canonicalUnit: "g",
      effectiveAt: expectedUtc,
      source: "operator_receipt",
      sourceReference: "invoice-42",
      reasonCode: "delivery",
      supersedesEventId: null,
      metadata: { note: "Chilled on arrival" }
    }
  );
});

test("receipts and waste require positive quantities while counts are not operator-queueable", () => {
  const base = {
    restaurantId: "restaurant-a",
    inventoryItemId: "chicken",
    canonicalUnit: "g" as const,
    effectiveAt: recentEffectiveAt()
  };
  assert.throws(
    () => requireInventoryOperation({ ...base, eventType: "count", quantity: 0 }),
    /supported inventory operation/
  );
  assert.throws(
    () => requireInventoryOperation({ ...base, eventType: "count", quantity: 12 }),
    /supported inventory operation/
  );
  assert.throws(
    () => requireInventoryOperation({ ...base, eventType: "receipt", quantity: 0 }),
    /greater than zero/
  );
  assert.throws(
    () => requireInventoryOperation({ ...base, eventType: "waste", quantity: 0 }),
    /greater than zero/
  );
});

test("stockouts are explicit zeroes with required reasons and unsupported event types fail closed", () => {
  const base = {
    restaurantId: "restaurant-a",
    inventoryItemId: "chicken",
    canonicalUnit: "g",
    effectiveAt: recentEffectiveAt()
  };
  assert.equal(
    requireInventoryOperation({
      ...base,
      eventType: "stockout",
      quantity: 0,
      reasonCode: "under_ordered"
    }).eventType,
    "stockout"
  );
  assert.equal(
    requireInventoryOperation({
      ...base,
      eventType: "stockout",
      quantity: 0,
      reasonCode: "under_ordered"
    }).reasonCode,
    "under_ordered"
  );
  assert.throws(
    () => requireInventoryOperation({ ...base, eventType: "stockout", quantity: 0 }),
    /Choose a stockout reason/
  );
  assert.throws(
    () =>
      requireInventoryOperation({
        ...base,
        eventType: "stockout",
        quantity: 1,
        reasonCode: "under_ordered"
      }),
    /must be zero/
  );
  assert.throws(
    () => requireInventoryOperation({ ...base, eventType: "correction", quantity: 1 }),
    /supported inventory operation/
  );
});

test("invalid units, times, anomalous quantities, and unbounded evidence are rejected", () => {
  const base = {
    restaurantId: "restaurant-a",
    inventoryItemId: "chicken",
    eventType: "receipt",
    quantity: 1,
    canonicalUnit: "g",
    effectiveAt: recentEffectiveAt()
  };
  assert.throws(() => requireInventoryOperation({ ...base, canonicalUnit: "lb" }), /grams/);
  assert.throws(() => requireInventoryOperation({ ...base, effectiveAt: "today" }), /valid inventory time/);
  assert.throws(() => requireInventoryOperation({ ...base, quantity: Number.NaN }), /valid inventory quantity/);
  assert.throws(() => requireInventoryOperation({ ...base, quantity: "" }), /valid inventory quantity/);
  assert.throws(() => requireInventoryOperation({ ...base, quantity: null }), /valid inventory quantity/);
  assert.throws(() => requireInventoryOperation({ ...base, quantity: false }), /valid inventory quantity/);
  assert.throws(() => requireInventoryOperation({ ...base, note: "x".repeat(501) }), /shorter note/);
  assert.throws(() => requireInventoryOperation({ ...base, sourceReference: "x".repeat(201) }), /shorter reference/);
  const farPast = new Date(Date.now() - 91 * 24 * 60 * 60 * 1000).toISOString();
  assert.throws(
    () => requireInventoryOperation({ ...base, effectiveAt: farPast }),
    /more recent inventory time/
  );
});
