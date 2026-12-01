import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertActivityEventRelatedEntityType,
  validateActivityEventRelatedEntityTypeEvidence
} from "../services/domain/activityEventRelatedEntityTypeIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201233000_activity_event_related_entity_type_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/activity_event_related_entity_type_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/activityEventRelatedEntityTypeIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleRelatedEntityType = "inventory_item";

test("validateActivityEventRelatedEntityTypeEvidence rejects padded keys", () => {
  assert.equal(
    validateActivityEventRelatedEntityTypeEvidence({
      relatedEntityType: sampleRelatedEntityType
    }),
    null
  );
  assert.equal(
    validateActivityEventRelatedEntityTypeEvidence({
      relatedEntityType: null
    }),
    null
  );
  assert.equal(
    validateActivityEventRelatedEntityTypeEvidence({
      relatedEntityType: `  ${sampleRelatedEntityType}  `
    }),
    "invalid_related_entity_type_shape"
  );
  assert.equal(
    validateActivityEventRelatedEntityTypeEvidence({
      relatedEntityType: `\t${sampleRelatedEntityType}\n`
    }),
    "invalid_related_entity_type_shape"
  );
  assert.equal(
    validateActivityEventRelatedEntityTypeEvidence({
      relatedEntityType: "   "
    }),
    "invalid_related_entity_type_shape"
  );
});

test("assertActivityEventRelatedEntityType rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertActivityEventRelatedEntityType(null), null);
  assert.equal(
    assertActivityEventRelatedEntityType(sampleRelatedEntityType),
    sampleRelatedEntityType
  );
  assert.throws(
    () => assertActivityEventRelatedEntityType(`  ${sampleRelatedEntityType}  `),
    /related entity type must be unpadded/i
  );
  assert.throws(
    () => assertActivityEventRelatedEntityType(`\t${sampleRelatedEntityType}\n`),
    /related entity type must be unpadded/i
  );
  assert.throws(
    () => assertActivityEventRelatedEntityType("   "),
    /related entity type must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_activity_event_related_entity_type_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.activity_events[\s\S]*enforce_activity_event_related_entity_type_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Activity event related entity type must be unpadded/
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
    /revoke all on function private\.enforce_activity_event_related_entity_type_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateActivityEventRelatedEntityTypeEvidence/);
  assert.match(evidence, /invalid_related_entity_type_shape/);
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
  assert.match(pgTap, /Activity event related entity type must be unpadded/);
  assert.match(pgTap, /padded related_entity_type/);
  assert.match(pgTap, /tab\/newline-padded related_entity_type/);
  assert.match(pgTap, /trimmed related_entity_type/);
  assert.match(pgTap, /null related_entity_type/);
  assert.match(
    pgTap,
    /padded twin of an existing trimmed related_entity_type/
  );
  assert.match(pgTap, /whitespace-only related_entity_type/);
  assert.match(pgTap, /RPC padded related_entity_type still trims/);
  assert.match(
    pgTap,
    /RPC padded related_entity_type stores the trimmed identity/
  );
});
