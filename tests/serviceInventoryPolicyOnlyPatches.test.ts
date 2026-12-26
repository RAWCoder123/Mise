import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const tipMigration = readFileSync(
  "supabase/migrations/20261105240000_inventory_lead_time_and_moq.sql",
  "utf8"
);
const shelfMigration = readFileSync(
  "supabase/migrations/20261105250000_inventory_shelf_life_days.sql",
  "utf8"
);
const safetyMigration = readFileSync(
  "supabase/migrations/20261105260000_inventory_safety_stock.sql",
  "utf8"
);
const tenantIsolation = readFileSync(
  "supabase/tests/database/tenant_isolation.test.sql",
  "utf8"
);
const edgeWorkflow = readFileSync(
  "supabase/functions/operational-workflows/index.ts",
  "utf8"
);
const demoRepository = readFileSync(
  "services/repositories/demoRepository.ts",
  "utf8"
);

test("service inventory update rejects current_quantity and only writes policy fields", () => {
  assert.match(
    tipMigration,
    /create or replace function private\.service_update_inventory_and_signals/i
  );
  assert.match(
    tipMigration,
    /safe_patch\s*-\s*array\[\s*'par_level',\s*'reorder_threshold',\s*'lead_time_days',\s*'minimum_order_quantity'\s*\]/i
  );
  assert.match(
    tipMigration,
    /set\s+par_level\s*=\s*item_row\.par_level[\s\S]*reorder_threshold\s*=\s*item_row\.reorder_threshold[\s\S]*lead_time_days\s*=\s*item_row\.lead_time_days[\s\S]*minimum_order_quantity\s*=\s*item_row\.minimum_order_quantity/i
  );
  assert.doesNotMatch(tipMigration, /set\s+current_quantity\s*=\s*item_row\.current_quantity/i);
  assert.doesNotMatch(tipMigration, /safe_patch\s*-\s*array\[[^\]]*'supplier_name'/i);

  // Soft-seq tip: shelf-life migration replaces the function and must retain tip policy fields.
  assert.match(
    shelfMigration,
    /create or replace function private\.service_update_inventory_and_signals/i
  );
  assert.match(
    shelfMigration,
    /safe_patch\s*-\s*array\[\s*'par_level',\s*'reorder_threshold',\s*'lead_time_days',\s*'minimum_order_quantity',\s*'shelf_life_days'\s*\]/i
  );
  assert.match(
    shelfMigration,
    /set\s+par_level\s*=\s*item_row\.par_level[\s\S]*reorder_threshold\s*=\s*item_row\.reorder_threshold[\s\S]*lead_time_days\s*=\s*item_row\.lead_time_days[\s\S]*minimum_order_quantity\s*=\s*item_row\.minimum_order_quantity[\s\S]*shelf_life_days\s*=\s*item_row\.shelf_life_days/i
  );
  assert.doesNotMatch(shelfMigration, /set\s+current_quantity\s*=\s*item_row\.current_quantity/i);
  assert.doesNotMatch(shelfMigration, /safe_patch\s*-\s*array\[[^\]]*'supplier_name'/i);

  // Soft-seq tip: safety-stock migration replaces the function and must retain tip + shelf fields.
  assert.match(
    safetyMigration,
    /create or replace function private\.service_update_inventory_and_signals/i
  );
  assert.match(
    safetyMigration,
    /safe_patch\s*-\s*array\[\s*'par_level',\s*'reorder_threshold',\s*'lead_time_days',\s*'minimum_order_quantity',\s*'shelf_life_days',\s*'safety_stock'\s*\]/i
  );
  assert.match(
    safetyMigration,
    /set\s+par_level\s*=\s*item_row\.par_level[\s\S]*reorder_threshold\s*=\s*item_row\.reorder_threshold[\s\S]*lead_time_days\s*=\s*item_row\.lead_time_days[\s\S]*minimum_order_quantity\s*=\s*item_row\.minimum_order_quantity[\s\S]*shelf_life_days\s*=\s*item_row\.shelf_life_days[\s\S]*safety_stock\s*=\s*item_row\.safety_stock/i
  );
  assert.doesNotMatch(safetyMigration, /set\s+current_quantity\s*=\s*item_row\.current_quantity/i);
  assert.doesNotMatch(safetyMigration, /safe_patch\s*-\s*array\[[^\]]*'supplier_name'/i);

  assert.match(
    edgeWorkflow,
    /new Set\(\[\s*"par_level",\s*"reorder_threshold",\s*"lead_time_days",\s*"minimum_order_quantity",\s*"shelf_life_days",\s*"safety_stock"\s*\]\)/i
  );
});

test("tenant isolation pins unaudited quantity rejection and policy-only atomic updates", () => {
  assert.match(
    tenantIsolation,
    /service inventory workflow rejects unaudited current_quantity patches/i
  );
  assert.match(
    tenantIsolation,
    /trusted workflow updates manager inventory policy and both operational signal sets atomically/i
  );
  assert.match(
    tenantIsolation,
    /policy patch does not rewrite on-hand quantity/i
  );
  assert.match(tenantIsolation, /\{"par_level":42\}/);
});

test("demo inventory signal updates reject current_quantity patches", () => {
  const method =
    demoRepository.match(
      /async\s+updateInventoryItemAndSignals\([\s\S]*?\n\s{4}\},/
    )?.[0] ?? "";
  assert.match(
    method,
    /hasOwnProperty\.call\(patch,\s*"current_quantity"\)/i
  );
  assert.match(method, /remain auditable/i);
});
