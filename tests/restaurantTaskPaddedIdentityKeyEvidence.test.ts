import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  normalizeCreateRestaurantTaskInput
} from "../services/domain/restaurantTasks";
import {
  validateClientTaskIdEvidence,
  validateRestaurantTaskSourceReferenceEvidence
} from "../services/domain/restaurantTaskIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261130140000_restaurant_task_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/restaurant_task_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync("services/domain/restaurantTasks.ts", "utf8");
const evidence = readFileSync(
  "services/domain/restaurantTaskIdentityKeyEvidence.ts",
  "utf8"
);

test("validateClientTaskIdEvidence rejects padded client task ids", () => {
  assert.equal(
    validateClientTaskIdEvidence({ clientTaskId: "client-task-ok" }),
    null
  );
  assert.equal(
    validateClientTaskIdEvidence({ clientTaskId: "  client-task-ok  " }),
    "invalid_client_task_id_shape"
  );
  assert.equal(
    validateClientTaskIdEvidence({ clientTaskId: "\tclient-task-ok\n" }),
    "invalid_client_task_id_shape"
  );
});

test("validateRestaurantTaskSourceReferenceEvidence rejects blank or padded refs", () => {
  assert.equal(
    validateRestaurantTaskSourceReferenceEvidence({ sourceReference: null }),
    null
  );
  assert.equal(
    validateRestaurantTaskSourceReferenceEvidence({ sourceReference: undefined }),
    null
  );
  assert.equal(
    validateRestaurantTaskSourceReferenceEvidence({ sourceReference: "" }),
    null
  );
  assert.equal(
    validateRestaurantTaskSourceReferenceEvidence({
      sourceReference: "inventory-risk:item-1"
    }),
    null
  );
  assert.equal(
    validateRestaurantTaskSourceReferenceEvidence({
      sourceReference: "  inventory-risk:item-1  "
    }),
    "invalid_source_reference_shape"
  );
  assert.equal(
    validateRestaurantTaskSourceReferenceEvidence({ sourceReference: "   " }),
    "invalid_source_reference_shape"
  );
});

test("normalizeCreateRestaurantTaskInput rejects padded identity keys", () => {
  assert.throws(
    () =>
      normalizeCreateRestaurantTaskInput({
        restaurantId: "restaurant-a",
        clientTaskId: "  client-padded-1  ",
        title: "Confirm count"
      }),
    /client task id must be non-blank and unpadded/i
  );
  assert.throws(
    () =>
      normalizeCreateRestaurantTaskInput({
        restaurantId: "restaurant-a",
        clientTaskId: "client-padded-2",
        title: "Confirm count",
        sourceReference: "  inventory-risk:item-1  "
      }),
    /source reference must be non-blank and unpadded/i
  );
});

test("normalizeCreateRestaurantTaskInput accepts trimmed identity keys", () => {
  const input = normalizeCreateRestaurantTaskInput({
    restaurantId: "restaurant-a",
    clientTaskId: "client-padded-ok",
    title: "Confirm count",
    sourceReference: "inventory-risk:item-1"
  });
  assert.equal(input.clientTaskId, "client-padded-ok");
  assert.equal(input.sourceReference, "inventory-risk:item-1");
});

test("blank client task ids still settle as requiredText invalid", () => {
  assert.throws(
    () =>
      normalizeCreateRestaurantTaskInput({
        restaurantId: "restaurant-a",
        clientTaskId: "   ",
        title: "Confirm count"
      }),
    /client task id is invalid/i
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_restaurant_task_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.restaurant_tasks[\s\S]*enforce_restaurant_task_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Restaurant task client task id must be non-blank and unpadded/
  );
  assert.match(
    migration,
    /Restaurant task source reference must be non-blank and unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function public\.create_restaurant_task/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_restaurant_task_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateClientTaskIdEvidence/);
  assert.match(domain, /validateRestaurantTaskSourceReferenceEvidence/);
  assert.match(evidence, /invalid_client_task_id_shape/);
  assert.match(evidence, /invalid_source_reference_shape/);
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
  assert.equal(planned, 10);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /Restaurant task client task id must be non-blank and unpadded/);
  assert.match(pgTap, /Restaurant task source reference must be non-blank and unpadded/);
  assert.match(pgTap, /padded client_task_id/);
  assert.match(pgTap, /padded source_reference/);
  assert.match(pgTap, /tab\/newline-padded client_task_id/);
  assert.match(pgTap, /RPC padded identity keys still trim/);
  assert.match(pgTap, /trimmed identity keys/);
});
