import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateActionOutcomeIdempotencyKeyEvidence } from "../services/domain/actionOutcomeIdentityKeyEvidence";
import { measureOutcome } from "../services/domain/miseActions";

const migrationPath =
  "supabase/migrations/20261130190000_action_outcome_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/action_outcome_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync("services/domain/miseActions.ts", "utf8");
const evidence = readFileSync(
  "services/domain/actionOutcomeIdentityKeyEvidence.ts",
  "utf8"
);

test("validateActionOutcomeIdempotencyKeyEvidence rejects padded keys", () => {
  assert.equal(
    validateActionOutcomeIdempotencyKeyEvidence({
      idempotencyKey: "supplier_delivery_outcome:client-ok"
    }),
    null
  );
  assert.equal(
    validateActionOutcomeIdempotencyKeyEvidence({
      idempotencyKey: "  supplier_delivery_outcome:client-ok  "
    }),
    "invalid_idempotency_key_shape"
  );
  assert.equal(
    validateActionOutcomeIdempotencyKeyEvidence({
      idempotencyKey: "\tsupplier_delivery_outcome:client-ok\n"
    }),
    "invalid_idempotency_key_shape"
  );
});

test("measureOutcome rejects padded idempotency keys", () => {
  assert.throws(
    () =>
      measureOutcome({
        restaurantId: "rest_outcomes",
        actionId: "action_1",
        expectedResult: { deliveryStatus: "received" },
        actualResult: { deliveryStatus: "received" },
        idempotencyKey: "  supplier_delivery_outcome:padded-1  "
      }),
    /idempotency key must be non-blank and unpadded/i
  );
});

test("measureOutcome rejects tab/newline-padded idempotency keys", () => {
  assert.throws(
    () =>
      measureOutcome({
        restaurantId: "rest_outcomes",
        actionId: "action_1",
        expectedResult: { deliveryStatus: "received" },
        actualResult: { deliveryStatus: "received" },
        idempotencyKey: "\tsupplier_delivery_outcome:padded-tab-1\n"
      }),
    /idempotency key must be non-blank and unpadded/i
  );
});

test("measureOutcome accepts trimmed idempotency keys", () => {
  const outcome = measureOutcome({
    restaurantId: "rest_outcomes",
    actionId: "action_1",
    expectedResult: { deliveryStatus: "received" },
    actualResult: { deliveryStatus: "received" },
    measuredAt: "2026-11-30T19:00:00.000Z",
    idempotencyKey: "supplier_delivery_outcome:client-ok"
  });
  assert.equal(outcome.idempotencyKey, "supplier_delivery_outcome:client-ok");
});

test("measureOutcome still rejects blank/whitespace idempotency keys", () => {
  assert.throws(
    () =>
      measureOutcome({
        restaurantId: "rest_outcomes",
        actionId: "action_1",
        expectedResult: { deliveryStatus: "received" },
        actualResult: { deliveryStatus: "received" },
        idempotencyKey: "   "
      }),
    /require an idempotency key/i
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_action_outcome_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.action_outcomes[\s\S]*enforce_action_outcome_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Action outcome idempotency key must be non-blank and unpadded/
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
  assert.match(
    migration,
    /revoke all on function private\.enforce_action_outcome_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateActionOutcomeIdempotencyKeyEvidence/);
  assert.match(evidence, /invalid_idempotency_key_shape/);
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
    /Action outcome idempotency key must be non-blank and unpadded/
  );
  assert.match(pgTap, /padded idempotency_key/);
  assert.match(pgTap, /tab\/newline-padded idempotency_key/);
  assert.match(pgTap, /trimmed identity keys/);
  assert.match(pgTap, /padded twin of an existing trimmed key/);
});
