import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const migration = readFileSync(
  "supabase/migrations/20261202160000_inventory_item_density_verification.sql",
  "utf8"
);

test("density migration adds bounded density columns and verified constraint", () => {
  assert.match(migration, /add column if not exists grams_per_milliliter numeric/i);
  assert.match(migration, /density_verification_status text not null default 'draft'/i);
  assert.match(migration, /inventory_items_verified_density_check/i);
  assert.match(migration, /grams_per_milliliter <= 100/i);
});

test("density verification RPC is manager-guarded and authenticated-only", () => {
  assert.match(
    migration,
    /create or replace function public\.verify_inventory_item_density\(/i
  );
  assert.match(migration, /private\.has_restaurant_role\(/i);
  assert.match(migration, /array\['owner', 'admin', 'manager'\]/i);
  assert.match(
    migration,
    /revoke all on function public\.verify_inventory_item_density\(uuid, uuid, numeric\)[\s\S]*from public, anon, authenticated/i
  );
  assert.match(
    migration,
    /grant execute on function public\.verify_inventory_item_density\(uuid, uuid, numeric\)[\s\S]*to authenticated/i
  );
});

test("density verification requires verified mass or volume canonical unit", () => {
  assert.match(
    migration,
    /Density verification requires a verified mass or volume canonical unit/i
  );
  assert.match(migration, /canonical_unit not in \('g', 'ml'\)/i);
});

test("unit changes clear previously verified density", () => {
  assert.match(migration, /clear_inventory_item_density_on_unit_change/i);
  assert.match(migration, /new\.density_verification_status := 'draft'/i);
  assert.match(migration, /new\.grams_per_milliliter := null/i);
});
