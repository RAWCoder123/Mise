import assert from "node:assert/strict";
import test from "node:test";

import {
  classifyDeliveryHistorySource,
  supplierNameFromDeliveryMetadata
} from "../services/domain/deliveryHistorySource";
import {
  OPERATOR_RECEIPT_SOURCE,
  SUPPLIER_DELIVERY_RECEIPT_SOURCE
} from "../services/domain/inventoryLedger";

test("classifyDeliveryHistorySource maps tip receipt allowlist labels", () => {
  assert.equal(classifyDeliveryHistorySource(OPERATOR_RECEIPT_SOURCE), "operator_receipt");
  assert.equal(
    classifyDeliveryHistorySource(` ${SUPPLIER_DELIVERY_RECEIPT_SOURCE} `),
    "supplier_delivery"
  );
  assert.equal(classifyDeliveryHistorySource("receiving"), "other");
  assert.equal(classifyDeliveryHistorySource(""), "other");
  assert.equal(classifyDeliveryHistorySource(null), "other");
  assert.equal(classifyDeliveryHistorySource(undefined), "other");
});

test("supplierNameFromDeliveryMetadata soft-nulls blank and non-string values", () => {
  assert.equal(
    supplierNameFromDeliveryMetadata({ supplierName: "Fresh Poultry Supply" }),
    "Fresh Poultry Supply"
  );
  assert.equal(supplierNameFromDeliveryMetadata({ supplierName: "  " }), null);
  assert.equal(supplierNameFromDeliveryMetadata({ supplierName: 12 }), null);
  assert.equal(supplierNameFromDeliveryMetadata({ note: "Morning drop" }), null);
  assert.equal(supplierNameFromDeliveryMetadata(null), null);
  assert.equal(supplierNameFromDeliveryMetadata(undefined), null);
});
