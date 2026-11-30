import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateActivityIdempotencyKeyEvidence } from "../services/domain/activityEventIdentityKeyEvidence";
import {
  activityIdempotencyKey,
  type ActivityEvent
} from "../services/domain/activityEvents";

const migrationPath =
  "supabase/migrations/20261130170000_activity_event_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/activity_event_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync("services/domain/activityEvents.ts", "utf8");
const evidence = readFileSync(
  "services/domain/activityEventIdentityKeyEvidence.ts",
  "utf8"
);

function baseEvent(
  overrides: Partial<ActivityEvent> & { metadata?: Record<string, unknown> } = {}
): Pick<
  ActivityEvent,
  "activityType" | "relatedEntityType" | "relatedEntityId" | "occurredAt" | "metadata"
> {
  const { metadata, ...rest } = overrides;
  return {
    activityType: "inventory_risk_detected",
    relatedEntityType: "inventory_item",
    relatedEntityId: "item:onions",
    occurredAt: "2026-11-30T17:00:00.000Z",
    metadata: { ...(metadata ?? {}) },
    ...rest
  };
}

test("validateActivityIdempotencyKeyEvidence rejects padded keys", () => {
  assert.equal(
    validateActivityIdempotencyKeyEvidence({
      idempotencyKey: "activity:client-ok"
    }),
    null
  );
  assert.equal(
    validateActivityIdempotencyKeyEvidence({
      idempotencyKey: "  activity:client-ok  "
    }),
    "invalid_idempotency_key_shape"
  );
  assert.equal(
    validateActivityIdempotencyKeyEvidence({
      idempotencyKey: "\tactivity:client-ok\n"
    }),
    "invalid_idempotency_key_shape"
  );
});

test("activityIdempotencyKey rejects padded explicit keys", () => {
  assert.throws(
    () =>
      activityIdempotencyKey(
        baseEvent({ metadata: { idempotencyKey: "  activity:padded-1  " } })
      ),
    /idempotency key must be non-blank and unpadded/i
  );
});

test("activityIdempotencyKey rejects tab/newline-padded explicit keys", () => {
  assert.throws(
    () =>
      activityIdempotencyKey(
        baseEvent({ metadata: { idempotencyKey: "\tactivity:padded-tab-1\n" } })
      ),
    /idempotency key must be non-blank and unpadded/i
  );
});

test("activityIdempotencyKey accepts trimmed explicit keys", () => {
  assert.equal(
    activityIdempotencyKey(
      baseEvent({ metadata: { idempotencyKey: "activity:client-ok" } })
    ),
    "activity:client-ok"
  );
});

test("activityIdempotencyKey falls through blank/whitespace explicit keys", () => {
  const derived = activityIdempotencyKey(
    baseEvent({ metadata: { idempotencyKey: "   " } })
  );
  assert.match(derived, /^inventory_risk_detected:/);
  assert.doesNotMatch(derived, /^\s|\s$/);
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_activity_event_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.activity_events[\s\S]*enforce_activity_event_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Activity event idempotency key must be non-blank and unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function private\.append_activity_event/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.service_append_activity_event/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_activity_event_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateActivityIdempotencyKeyEvidence/);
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
    /Activity event idempotency key must be non-blank and unpadded/
  );
  assert.match(pgTap, /padded idempotency_key/);
  assert.match(pgTap, /tab\/newline-padded idempotency_key/);
  assert.match(pgTap, /RPC padded identity keys still trim/);
  assert.match(pgTap, /trimmed identity keys/);
});
