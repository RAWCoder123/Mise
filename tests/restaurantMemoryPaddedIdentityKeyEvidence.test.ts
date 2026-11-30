import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertRestaurantMemoryDedupeKey,
  validateRestaurantMemoryDedupeKeyEvidence
} from "../services/domain/restaurantMemoryIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261130210000_restaurant_memory_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/restaurant_memory_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/restaurantMemoryIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

test("validateRestaurantMemoryDedupeKeyEvidence rejects padded keys", () => {
  assert.equal(
    validateRestaurantMemoryDedupeKeyEvidence({
      dedupeKey: "supplier-delivery-outcome:evidence produce"
    }),
    null
  );
  assert.equal(
    validateRestaurantMemoryDedupeKeyEvidence({
      dedupeKey: "  supplier-delivery-outcome:evidence produce  "
    }),
    "invalid_dedupe_key_shape"
  );
  assert.equal(
    validateRestaurantMemoryDedupeKeyEvidence({
      dedupeKey: "\tsupplier-delivery-outcome:evidence produce\n"
    }),
    "invalid_dedupe_key_shape"
  );
});

test("assertRestaurantMemoryDedupeKey rejects padded keys", () => {
  assert.throws(
    () =>
      assertRestaurantMemoryDedupeKey(
        "  supplier-delivery-outcome:evidence produce  "
      ),
    /dedupe key must be non-blank and unpadded/i
  );
});

test("assertRestaurantMemoryDedupeKey rejects tab/newline-padded keys", () => {
  assert.throws(
    () =>
      assertRestaurantMemoryDedupeKey(
        "\tsupplier-delivery-outcome:evidence produce\n"
      ),
    /dedupe key must be non-blank and unpadded/i
  );
});

test("assertRestaurantMemoryDedupeKey accepts trimmed keys with mid-string spaces", () => {
  assert.equal(
    assertRestaurantMemoryDedupeKey(
      "supplier-delivery-outcome:evidence produce"
    ),
    "supplier-delivery-outcome:evidence produce"
  );
});

test("assertRestaurantMemoryDedupeKey still rejects blank/whitespace keys", () => {
  assert.throws(
    () => assertRestaurantMemoryDedupeKey("   "),
    /require a dedupe key/i
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_restaurant_memory_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.restaurant_memories[\s\S]*enforce_restaurant_memory_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Restaurant memory dedupe key must be non-blank and unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function public\.record_supplier_delivery/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.record_supplier_delivery/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.update_restaurant_memory/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_restaurant_memory_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateRestaurantMemoryDedupeKeyEvidence/);
  assert.match(evidence, /invalid_dedupe_key_shape/);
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
  assert.equal(planned, 8);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(
    pgTap,
    /Restaurant memory dedupe key must be non-blank and unpadded/
  );
  assert.match(pgTap, /padded dedupe_key/);
  assert.match(pgTap, /tab\/newline-padded dedupe_key/);
  assert.match(pgTap, /trimmed identity keys with mid-string spaces/);
  assert.match(pgTap, /padded twin of an existing trimmed key/);
});
