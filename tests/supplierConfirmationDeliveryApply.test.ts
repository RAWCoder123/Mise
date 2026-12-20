import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  deliveryDateKeyFromConfirmationAt,
  proposeSupplierConfirmationDeliveryApply,
  restaurantTimeZoneForConfirmationDeliveryApply,
  selectConfirmationDeliveryApplyCandidate,
  type SupplierOrderConfirmationRecord
} from "../services/domain/supplierConfirmationDeliveryApply";

const baseConfirmation = (
  overrides: Partial<SupplierOrderConfirmationRecord> = {}
): SupplierOrderConfirmationRecord => ({
  id: "conf-1",
  restaurant_id: "rest-a",
  supplier_order_id: "order-1",
  confirmation_status: "changed",
  confirmation_reference: "REF-1",
  expected_delivery_at: "2026-09-05T15:00:00.000Z",
  received_at: "2026-09-02T12:00:00.000Z",
  source: "manager_manual",
  idempotency_key: "manager_confirmation:client-1",
  created_at: "2026-09-02T12:00:00.000Z",
  ...overrides
});

test("confirmation timestamps convert to restaurant calendar delivery dates", () => {
  assert.equal(
    deliveryDateKeyFromConfirmationAt("2026-09-05T15:00:00.000Z", "UTC"),
    "2026-09-05"
  );
  assert.equal(deliveryDateKeyFromConfirmationAt("", "UTC"), null);
  assert.equal(deliveryDateKeyFromConfirmationAt("not-a-date", "UTC"), null);
});

test("confirmation delivery apply UTC inventing is proven and fail-closed", () => {
  // At 2026-07-20T01:00:00.000Z America/New_York is still Jul 19. The previous
  // helper path `timeZone.trim() || "UTC"` invented Jul 20 whenever the
  // restaurant timezone was blank.
  const stamp = "2026-07-20T01:00:00.000Z";
  const timeZone = "America/New_York";
  const nyc = deliveryDateKeyFromConfirmationAt(stamp, timeZone);
  const previousInventZone = "" as string;
  const previousInvent = (() => {
    const zone = previousInventZone.trim() || "UTC";
    return deliveryDateKeyFromConfirmationAt(stamp, zone);
  })();

  assert.equal(nyc, "2026-07-19");
  assert.equal(previousInvent, "2026-07-20");
  assert.notEqual(nyc, previousInvent);

  assert.equal(restaurantTimeZoneForConfirmationDeliveryApply(timeZone), timeZone);

  const padded = `\u2003${timeZone}\u2003`;
  assert.equal(padded.trim(), timeZone);
  assert.throws(
    () => restaurantTimeZoneForConfirmationDeliveryApply(padded),
    /Confirmation delivery apply requires a valid restaurant timezone/
  );
  assert.throws(
    () => restaurantTimeZoneForConfirmationDeliveryApply("\u2003"),
    /Confirmation delivery apply requires a restaurant timezone/
  );
  assert.throws(
    () => restaurantTimeZoneForConfirmationDeliveryApply(""),
    /Confirmation delivery apply requires a restaurant timezone/
  );
  assert.throws(
    () => restaurantTimeZoneForConfirmationDeliveryApply(null),
    /Confirmation delivery apply requires a restaurant timezone/
  );
  assert.throws(
    () => restaurantTimeZoneForConfirmationDeliveryApply(undefined),
    /Confirmation delivery apply requires a restaurant timezone/
  );
  assert.throws(
    () => restaurantTimeZoneForConfirmationDeliveryApply("Not/A_Real_Zone"),
    /Confirmation delivery apply requires a valid restaurant timezone/
  );
  assert.throws(
    () => deliveryDateKeyFromConfirmationAt(stamp, ""),
    /Confirmation delivery apply requires a restaurant timezone/
  );
  assert.throws(
    () => deliveryDateKeyFromConfirmationAt(stamp, padded),
    /Confirmation delivery apply requires a valid restaurant timezone/
  );

  const domain = readFileSync(
    "services/domain/supplierConfirmationDeliveryApply.ts",
    "utf8"
  );
  assert.match(domain, /restaurantTimeZoneForConfirmationDeliveryApply/);
  assert.match(domain, /Do not Unicode-trim into a clean IANA identity/);
  assert.doesNotMatch(domain, /const zone = timeZone\.trim\(\)\s*\|\|\s*"UTC"/);
});

test("apply proposal accepts changed confirmations on sent orders with a new date", () => {
  const proposal = proposeSupplierConfirmationDeliveryApply({
    restaurantId: "rest-a",
    orderId: "order-1",
    orderStatus: "sent",
    currentDeliveryDate: "2026-09-03",
    timeZone: "UTC",
    confirmation: baseConfirmation()
  });
  assert.equal(proposal.ok, true);
  if (proposal.ok) {
    assert.equal(proposal.deliveryDate, "2026-09-05");
    assert.equal(proposal.previousDeliveryDate, "2026-09-03");
    assert.equal(proposal.confirmationId, "conf-1");
  }
});

test("apply proposal refuses rejected, draft, cross-tenant, and already-applied cases", () => {
  assert.equal(
    proposeSupplierConfirmationDeliveryApply({
      restaurantId: "rest-a",
      orderId: "order-1",
      orderStatus: "sent",
      currentDeliveryDate: "2026-09-05",
      timeZone: "UTC",
      confirmation: baseConfirmation()
    }).ok,
    false
  );
  assert.equal(
    (
      proposeSupplierConfirmationDeliveryApply({
        restaurantId: "rest-a",
        orderId: "order-1",
        orderStatus: "draft",
        currentDeliveryDate: "2026-09-03",
        timeZone: "UTC",
        confirmation: baseConfirmation()
      }) as { reason: string }
    ).reason,
    "order_not_sent"
  );
  assert.equal(
    (
      proposeSupplierConfirmationDeliveryApply({
        restaurantId: "rest-a",
        orderId: "order-1",
        orderStatus: "sent",
        currentDeliveryDate: "2026-09-03",
        timeZone: "UTC",
        confirmation: baseConfirmation({ confirmation_status: "rejected" })
      }) as { reason: string }
    ).reason,
    "rejected_or_unverified"
  );
  assert.equal(
    (
      proposeSupplierConfirmationDeliveryApply({
        restaurantId: "rest-b",
        orderId: "order-1",
        orderStatus: "sent",
        currentDeliveryDate: "2026-09-03",
        timeZone: "UTC",
        confirmation: baseConfirmation()
      }) as { reason: string }
    ).reason,
    "cross_tenant"
  );
});

test("candidate selection prefers the latest applicable confirmation", () => {
  const candidate = selectConfirmationDeliveryApplyCandidate({
    restaurantId: "rest-a",
    orderId: "order-1",
    orderStatus: "sent",
    currentDeliveryDate: "2026-09-03",
    timeZone: "UTC",
    confirmations: [
      baseConfirmation({
        id: "older",
        received_at: "2026-09-01T12:00:00.000Z",
        expected_delivery_at: "2026-09-04T15:00:00.000Z"
      }),
      baseConfirmation({
        id: "newer",
        received_at: "2026-09-02T18:00:00.000Z",
        expected_delivery_at: "2026-09-06T15:00:00.000Z"
      }),
      baseConfirmation({
        id: "rejected",
        confirmation_status: "rejected",
        received_at: "2026-09-03T01:00:00.000Z",
        expected_delivery_at: "2026-09-07T15:00:00.000Z"
      })
    ]
  });
  assert.ok(candidate);
  assert.equal(candidate?.confirmationId, "newer");
  assert.equal(candidate?.proposedDeliveryDate, "2026-09-06");
});
