import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  parseInventoryOperatorAction,
  resolveInventoryOperatorAction
} from "../services/domain/inventoryOperatorAction";

test("parseInventoryOperatorAction accepts known ledger actions case-insensitively", () => {
  assert.equal(parseInventoryOperatorAction("waste"), "waste");
  assert.equal(parseInventoryOperatorAction("RECEIPT"), "receipt");
  assert.equal(parseInventoryOperatorAction(" Stockout "), "stockout");
});

test("parseInventoryOperatorAction fails closed to receipt for unknown or empty values", () => {
  assert.equal(parseInventoryOperatorAction(undefined), "receipt");
  assert.equal(parseInventoryOperatorAction(null), "receipt");
  assert.equal(parseInventoryOperatorAction(""), "receipt");
  assert.equal(parseInventoryOperatorAction("   "), "receipt");
  assert.equal(parseInventoryOperatorAction("count"), "receipt");
  assert.equal(parseInventoryOperatorAction("delete"), "receipt");
  assert.equal(parseInventoryOperatorAction("waste;drop"), "receipt");
});

test("resolveInventoryOperatorAction forces waste for staff-waste-only memberships", () => {
  assert.equal(
    resolveInventoryOperatorAction({ requested: "receipt", staffWasteOnly: true }),
    "waste"
  );
  assert.equal(
    resolveInventoryOperatorAction({ requested: "stockout", staffWasteOnly: true }),
    "waste"
  );
  assert.equal(
    resolveInventoryOperatorAction({ requested: "waste", staffWasteOnly: false }),
    "waste"
  );
  assert.equal(
    resolveInventoryOperatorAction({ requested: "receipt", staffWasteOnly: false }),
    "receipt"
  );
});

test("inventory detail honors operation query param and waste hub deep-links waste", () => {
  const detail = readFileSync("app/inventory/[id].tsx", "utf8");
  const waste = readFileSync("app/more/waste.tsx", "utf8");

  assert.match(detail, /parseInventoryOperatorAction/);
  assert.match(detail, /resolveInventoryOperatorAction/);
  assert.match(detail, /operation\?:/);
  assert.match(detail, /setOperation\(initialOperation\)/);
  assert.match(detail, /staffWasteOnly/);

  assert.match(waste, /filterWasteRecordInventoryBySearch/);
  assert.match(waste, /operation=waste/);
  assert.match(waste, /waste\.search\.placeholder/);
  assert.doesNotMatch(waste, /router\.push\("\/inventory"\)/);
});
