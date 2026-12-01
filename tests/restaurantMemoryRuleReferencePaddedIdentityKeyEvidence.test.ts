import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertRestaurantMemoryRuleReference,
  validateRestaurantMemoryRuleReferenceEvidence
} from "../services/domain/restaurantMemoryRuleReferenceIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201210000_restaurant_memory_rule_reference_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/restaurant_memory_rule_reference_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/restaurantMemoryRuleReferenceIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleRuleReference = "autonomy-rule:stockout-approval";

test("validateRestaurantMemoryRuleReferenceEvidence rejects padded keys", () => {
  assert.equal(
    validateRestaurantMemoryRuleReferenceEvidence({
      ruleReference: sampleRuleReference
    }),
    null
  );
  assert.equal(
    validateRestaurantMemoryRuleReferenceEvidence({
      ruleReference: null
    }),
    null
  );
  assert.equal(
    validateRestaurantMemoryRuleReferenceEvidence({
      ruleReference: `  ${sampleRuleReference}  `
    }),
    "invalid_rule_reference_shape"
  );
  assert.equal(
    validateRestaurantMemoryRuleReferenceEvidence({
      ruleReference: `\t${sampleRuleReference}\n`
    }),
    "invalid_rule_reference_shape"
  );
  assert.equal(
    validateRestaurantMemoryRuleReferenceEvidence({
      ruleReference: "   "
    }),
    "invalid_rule_reference_shape"
  );
});

test("assertRestaurantMemoryRuleReference rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertRestaurantMemoryRuleReference(null), null);
  assert.equal(
    assertRestaurantMemoryRuleReference(sampleRuleReference),
    sampleRuleReference
  );
  assert.throws(
    () => assertRestaurantMemoryRuleReference(`  ${sampleRuleReference}  `),
    /rule reference must be unpadded/i
  );
  assert.throws(
    () => assertRestaurantMemoryRuleReference(`\t${sampleRuleReference}\n`),
    /rule reference must be unpadded/i
  );
  assert.throws(
    () => assertRestaurantMemoryRuleReference("   "),
    /rule reference must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_restaurant_memory_rule_reference_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on public\.restaurant_memories[\s\S]*enforce_restaurant_memory_rule_reference_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Restaurant memory rule reference must be unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function public\.update_restaurant_memory/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.record_supplier_delivery/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_restaurant_memory_rule_reference_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateRestaurantMemoryRuleReferenceEvidence/);
  assert.match(evidence, /invalid_rule_reference_shape/);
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
  assert.match(pgTap, /Restaurant memory rule reference must be unpadded/);
  assert.match(pgTap, /padded rule_reference/);
  assert.match(pgTap, /tab\/newline-padded rule_reference/);
  assert.match(pgTap, /trimmed rule_reference/);
  assert.match(pgTap, /null rule_reference/);
  assert.match(
    pgTap,
    /padded twin of an existing trimmed rule_reference/
  );
  assert.match(pgTap, /whitespace-only rule_reference/);
  assert.match(pgTap, /direct update rejects padded rule_reference/);
  assert.match(pgTap, /direct update accepts trimmed rule_reference/);
});
