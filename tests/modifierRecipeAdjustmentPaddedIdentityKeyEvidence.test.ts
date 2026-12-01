import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertModifierRecipeExternalModifierId,
  validateModifierRecipeExternalModifierIdEvidence
} from "../services/domain/modifierRecipeAdjustmentIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201040000_modifier_recipe_adjustment_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/modifier_recipe_adjustment_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/modifierRecipeAdjustmentIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleExternalModifierId = "MXXXXPADDEDMODIFIER01";

test("validateModifierRecipeExternalModifierIdEvidence rejects padded keys", () => {
  assert.equal(
    validateModifierRecipeExternalModifierIdEvidence({
      externalModifierId: sampleExternalModifierId
    }),
    null
  );
  assert.equal(
    validateModifierRecipeExternalModifierIdEvidence({
      externalModifierId: `  ${sampleExternalModifierId}  `
    }),
    "invalid_external_modifier_id_shape"
  );
  assert.equal(
    validateModifierRecipeExternalModifierIdEvidence({
      externalModifierId: `\t${sampleExternalModifierId}\n`
    }),
    "invalid_external_modifier_id_shape"
  );
});

test("assertModifierRecipeExternalModifierId rejects padded keys", () => {
  assert.throws(
    () =>
      assertModifierRecipeExternalModifierId(`  ${sampleExternalModifierId}  `),
    /external modifier id must be non-blank and unpadded/i
  );
});

test("assertModifierRecipeExternalModifierId rejects tab/newline-padded keys", () => {
  assert.throws(
    () =>
      assertModifierRecipeExternalModifierId(`\t${sampleExternalModifierId}\n`),
    /external modifier id must be non-blank and unpadded/i
  );
});

test("assertModifierRecipeExternalModifierId accepts trimmed keys", () => {
  assert.equal(
    assertModifierRecipeExternalModifierId(sampleExternalModifierId),
    sampleExternalModifierId
  );
});

test("assertModifierRecipeExternalModifierId still rejects blank/whitespace keys", () => {
  assert.throws(
    () => assertModifierRecipeExternalModifierId("   "),
    /require an external modifier id/i
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_modifier_recipe_adjustment_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.modifier_recipe_adjustments[\s\S]*enforce_modifier_recipe_adjustment_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /modifier recipe adjustment external modifier id must be non-blank and unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function private\.complete_square_oauth/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.sync_square/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_modifier_recipe_adjustment_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateModifierRecipeExternalModifierIdEvidence/);
  assert.match(evidence, /invalid_external_modifier_id_shape/);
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
    /modifier recipe adjustment external modifier id must be non-blank and unpadded/
  );
  assert.match(pgTap, /padded external_modifier_id/);
  assert.match(pgTap, /tab\/newline-padded external_modifier_id/);
  assert.match(pgTap, /trimmed identity keys/);
  assert.match(pgTap, /padded twin of an existing trimmed key/);
});
