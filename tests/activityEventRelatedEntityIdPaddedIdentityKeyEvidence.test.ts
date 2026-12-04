import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertActivityEventRelatedEntityId,
  validateActivityEventRelatedEntityIdEvidence
} from "../services/domain/activityEventRelatedEntityIdIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201220000_activity_event_related_entity_id_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/activity_event_related_entity_id_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/activityEventRelatedEntityIdIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleRelatedEntityId = "inventory_item:stockout-item-1";

test("validateActivityEventRelatedEntityIdEvidence rejects padded keys", () => {
  assert.equal(
    validateActivityEventRelatedEntityIdEvidence({
      relatedEntityId: sampleRelatedEntityId
    }),
    null
  );
  assert.equal(
    validateActivityEventRelatedEntityIdEvidence({
      relatedEntityId: null
    }),
    null
  );
  assert.equal(
    validateActivityEventRelatedEntityIdEvidence({
      relatedEntityId: `  ${sampleRelatedEntityId}  `
    }),
    "invalid_related_entity_id_shape"
  );
  assert.equal(
    validateActivityEventRelatedEntityIdEvidence({
      relatedEntityId: `\t${sampleRelatedEntityId}\n`
    }),
    "invalid_related_entity_id_shape"
  );
  assert.equal(
    validateActivityEventRelatedEntityIdEvidence({
      relatedEntityId: "   "
    }),
    "invalid_related_entity_id_shape"
  );
});

test("assertActivityEventRelatedEntityId rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertActivityEventRelatedEntityId(null), null);
  assert.equal(
    assertActivityEventRelatedEntityId(sampleRelatedEntityId),
    sampleRelatedEntityId
  );
  assert.throws(
    () => assertActivityEventRelatedEntityId(`  ${sampleRelatedEntityId}  `),
    /related entity id must be unpadded/i
  );
  assert.throws(
    () => assertActivityEventRelatedEntityId(`\t${sampleRelatedEntityId}\n`),
    /related entity id must be unpadded/i
  );
  assert.throws(
    () => assertActivityEventRelatedEntityId("   "),
    /related entity id must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_activity_event_related_entity_id_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.activity_events[\s\S]*enforce_activity_event_related_entity_id_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Activity event related entity id must be unpadded/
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
    /revoke all on function private\.enforce_activity_event_related_entity_id_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateActivityEventRelatedEntityIdEvidence/);
  assert.match(evidence, /invalid_related_entity_id_shape/);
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
  assert.equal(planned, 11);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /Activity event related entity id must be unpadded/);
  assert.match(pgTap, /padded related_entity_id/);
  assert.match(pgTap, /tab\/newline-padded related_entity_id/);
  assert.match(pgTap, /trimmed related_entity_id/);
  assert.match(pgTap, /null related_entity_id/);
  assert.match(
    pgTap,
    /padded twin of an existing trimmed related_entity_id/
  );
  assert.match(pgTap, /whitespace-only related_entity_id/);
  assert.match(pgTap, /RPC padded related_entity_id still trims/);
  assert.match(
    pgTap,
    /RPC padded related_entity_id stores the trimmed identity/
  );
});
