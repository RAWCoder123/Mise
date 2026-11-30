import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateMiseActionIdempotencyKeyEvidence } from "../services/domain/miseActionIdentityKeyEvidence";
import {
  createPreparedAction,
  miseActionIdempotencyKey
} from "../services/domain/miseActions";

const migrationPath =
  "supabase/migrations/20261130180000_mise_action_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/mise_action_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync("services/domain/miseActions.ts", "utf8");
const evidence = readFileSync(
  "services/domain/miseActionIdentityKeyEvidence.ts",
  "utf8"
);

test("validateMiseActionIdempotencyKeyEvidence rejects padded keys", () => {
  assert.equal(
    validateMiseActionIdempotencyKeyEvidence({
      idempotencyKey: "mise_action:client-ok"
    }),
    null
  );
  assert.equal(
    validateMiseActionIdempotencyKeyEvidence({
      idempotencyKey: "  mise_action:client-ok  "
    }),
    "invalid_idempotency_key_shape"
  );
  assert.equal(
    validateMiseActionIdempotencyKeyEvidence({
      idempotencyKey: "\tmise_action:client-ok\n"
    }),
    "invalid_idempotency_key_shape"
  );
});

test("createPreparedAction rejects padded idempotency keys", () => {
  assert.throws(
    () =>
      createPreparedAction({
        restaurantId: "rest_actions",
        actionType: "create_internal_task",
        idempotencyKey: "  mise_action:padded-1  "
      }),
    /idempotency key must be non-blank and unpadded/i
  );
});

test("createPreparedAction rejects tab/newline-padded idempotency keys", () => {
  assert.throws(
    () =>
      createPreparedAction({
        restaurantId: "rest_actions",
        actionType: "create_internal_task",
        idempotencyKey: "\tmise_action:padded-tab-1\n"
      }),
    /idempotency key must be non-blank and unpadded/i
  );
});

test("createPreparedAction accepts trimmed idempotency keys", () => {
  const action = createPreparedAction({
    restaurantId: "rest_actions",
    actionType: "create_internal_task",
    idempotencyKey: "mise_action:client-ok",
    now: "2026-11-30T18:00:00.000Z"
  });
  assert.equal(action.idempotencyKey, "mise_action:client-ok");
});

test("createPreparedAction still rejects blank/whitespace idempotency keys", () => {
  assert.throws(
    () =>
      createPreparedAction({
        restaurantId: "rest_actions",
        actionType: "create_internal_task",
        idempotencyKey: "   "
      }),
    /require an idempotency key/i
  );
});

test("miseActionIdempotencyKey still emits unpadded constructed keys", () => {
  const key = miseActionIdempotencyKey(
    " rest_actions ",
    "send_supplier_order",
    " order_1 "
  );
  assert.equal(key, "rest_actions:send_supplier_order:order_1");
  assert.equal(
    validateMiseActionIdempotencyKeyEvidence({ idempotencyKey: key }),
    null
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_mise_action_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.mise_actions[\s\S]*enforce_mise_action_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Mise action idempotency key must be non-blank and unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function public\.decide_mise_action/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_record_mise_action_failure/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_mise_action_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateMiseActionIdempotencyKeyEvidence/);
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
    /Mise action idempotency key must be non-blank and unpadded/
  );
  assert.match(pgTap, /padded idempotency_key/);
  assert.match(pgTap, /tab\/newline-padded idempotency_key/);
  assert.match(pgTap, /trimmed identity keys/);
  assert.match(pgTap, /padded twin of an existing trimmed key/);
});
