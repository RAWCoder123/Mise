import assert from "node:assert/strict";
import test from "node:test";

import {
  convertRecipeQuantityToInventoryUnit,
  inventoryUnitsAreCompatible,
  recipeQuantityInInventoryUnit,
  standardCanonicalUnit
} from "../services/domain/inventoryUnits";
import { buildInventoryPrediction } from "../services/domain/miseDomain";
import type { InventoryItem, MenuItemIngredient, PosSale } from "../types/mise";

test("standard canonical units mirror hosted purchase-authority dimensions", () => {
  assert.equal(standardCanonicalUnit("oz"), "g");
  assert.equal(standardCanonicalUnit("lb"), "g");
  assert.equal(standardCanonicalUnit("fl oz"), "ml");
  assert.equal(standardCanonicalUnit("liter"), "ml");
  assert.equal(standardCanonicalUnit("each"), "each");
  assert.equal(standardCanonicalUnit("case"), null);
});

test("same-dimension standard units are compatible without requiring identical labels", () => {
  assert.equal(inventoryUnitsAreCompatible("lb", "oz"), true);
  assert.equal(inventoryUnitsAreCompatible("kg", "g"), true);
  assert.equal(inventoryUnitsAreCompatible("l", "ml"), true);
  assert.equal(inventoryUnitsAreCompatible("lb", "ml"), false);
  assert.equal(inventoryUnitsAreCompatible("case", "each"), false);
  assert.equal(inventoryUnitsAreCompatible("case", "each", "each"), true);
});

test("recipe quantities convert into inventory storage units within one dimension", () => {
  assert.equal(convertRecipeQuantityToInventoryUnit(16, "oz", "lb"), 1);
  assert.equal(convertRecipeQuantityToInventoryUnit(1000, "g", "kg"), 1);
  assert.equal(convertRecipeQuantityToInventoryUnit(1000, "ml", "l"), 1);
  assert.equal(convertRecipeQuantityToInventoryUnit(2, "lb", "lb"), 2);
  assert.equal(convertRecipeQuantityToInventoryUnit(8, "oz", "ml"), null);
  assert.equal(convertRecipeQuantityToInventoryUnit(1, "case", "lb"), null);
});

test("prediction depletes lb inventory from an oz recipe using exact mass conversion", () => {
  const item: InventoryItem = {
    id: "item-oil",
    restaurant_id: "restaurant-a",
    item_name: "Olive Oil",
    category: "Dry Goods",
    unit: "lb",
    current_quantity: 10,
    par_level: 12,
    reorder_threshold: 4,
    estimated_unit_cost: 3,
    supplier_id: "10000000-0000-4000-8000-000000000008",
    supplier_name: "Supplier A",
    last_updated: "2026-07-14T12:00:00.000Z",
    canonical_unit: "g",
    canonical_quantity_per_unit: 453.59237,
    canonical_unit_verification_status: "verified",
    canonical_unit_verified_at: "2026-07-14T12:00:00.000Z",
    canonical_unit_verified_by: "manager-1"
  };
  const mapping: MenuItemIngredient = {
    id: "mapping-1",
    restaurant_id: "restaurant-a",
    menu_item_name: "Dressing",
    inventory_item_id: item.id,
    quantity_used_per_sale: 16,
    unit: "oz"
  };
  const sale: PosSale = {
    id: "sale-1",
    restaurant_id: "restaurant-a",
    sale_date: "2026-07-14",
    item_name: "Dressing",
    category: "Sides",
    quantity_sold: 2,
    gross_sales: 8,
    net_sales: 8,
    source_pos: "Test POS",
    created_at: "2026-07-14T18:00:00.000Z"
  };

  assert.equal(
    recipeQuantityInInventoryUnit({
      quantity: 16,
      recipeUnit: "oz",
      inventoryUnit: "lb",
      inventoryCanonicalUnit: "g"
    }),
    1
  );

  const prediction = buildInventoryPrediction(item, [sale], [mapping], "2026-07-14");
  assert.equal(prediction.todayDepletion, 2);
  assert.equal(prediction.projectedQuantity, 8);
});
