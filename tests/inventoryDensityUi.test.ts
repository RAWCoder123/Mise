import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

test("inventory detail exposes manager density verification", () => {
  const source = readFileSync("app/inventory/[id].tsx", "utf8");
  assert.match(source, /verifyInventoryItemDensity/);
  assert.match(source, /submitDensityVerification/);
  assert.match(source, /inventory\.ops\.density\.submit/);
  assert.match(source, /isDensityReady/);
});

test("inventory application routes density verification through the guarded repository RPC", () => {
  const source = readFileSync("services/application/inventory.ts", "utf8");
  assert.match(source, /export async function verifyInventoryItemDensity/);
  assert.match(source, /assertDensityVerificationInput/);
  assert.match(source, /repository\.verifyInventoryItemDensity/);
});

test("supabase repository calls verify_inventory_item_density", () => {
  const source = readFileSync("services/repositories/supabaseRepository.ts", "utf8");
  assert.match(source, /verifyInventoryItemDensity/);
  assert.match(source, /client\.rpc\(\s*"verify_inventory_item_density"/);
});

test("EN ES and ZH catalogs include density verification copy", () => {
  const catalog = readFileSync("i18n/catalog.ts", "utf8");
  for (const key of [
    "inventory.ops.density.body",
    "inventory.ops.density.submit",
    "inventory.ops.density.success",
    "inventory.ops.density.viewOnly"
  ]) {
    const matches = catalog.match(new RegExp(`"${key.replace(/\./g, "\\.")}"`, "g")) ?? [];
    assert.equal(matches.length, 3, `${key} should appear once per locale`);
  }
});
