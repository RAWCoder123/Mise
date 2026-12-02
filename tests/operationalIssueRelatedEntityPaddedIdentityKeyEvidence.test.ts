import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertOperationalIssueRelatedEntityId,
  assertOperationalIssueRelatedEntityType,
  validateOperationalIssueRelatedEntityIdEvidence,
  validateOperationalIssueRelatedEntityTypeEvidence
} from "../services/domain/operationalIssueRelatedEntityIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261202070000_operational_issue_related_entity_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/operational_issue_related_entity_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/operationalIssueRelatedEntityIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleRelatedEntityId = "f2000000-0000-4000-8000-000000000013";
const sampleRelatedEntityType = "inventory_item";

test("validateOperationalIssueRelatedEntityIdEvidence rejects padded keys", () => {
  assert.equal(
    validateOperationalIssueRelatedEntityIdEvidence({
      relatedEntityId: sampleRelatedEntityId
    }),
    null
  );
  assert.equal(
    validateOperationalIssueRelatedEntityIdEvidence({
      relatedEntityId: null
    }),
    null
  );
  assert.equal(
    validateOperationalIssueRelatedEntityIdEvidence({
      relatedEntityId: `  ${sampleRelatedEntityId}  `
    }),
    "invalid_identity_key_shape"
  );
  assert.equal(
    validateOperationalIssueRelatedEntityIdEvidence({
      relatedEntityId: `\t${sampleRelatedEntityId}\n`
    }),
    "invalid_identity_key_shape"
  );
  assert.equal(
    validateOperationalIssueRelatedEntityIdEvidence({
      relatedEntityId: "   "
    }),
    "invalid_identity_key_shape"
  );
});

test("validateOperationalIssueRelatedEntityTypeEvidence rejects padded keys", () => {
  assert.equal(
    validateOperationalIssueRelatedEntityTypeEvidence({
      relatedEntityType: sampleRelatedEntityType
    }),
    null
  );
  assert.equal(
    validateOperationalIssueRelatedEntityTypeEvidence({
      relatedEntityType: null
    }),
    null
  );
  assert.equal(
    validateOperationalIssueRelatedEntityTypeEvidence({
      relatedEntityType: `  ${sampleRelatedEntityType}  `
    }),
    "invalid_identity_key_shape"
  );
  assert.equal(
    validateOperationalIssueRelatedEntityTypeEvidence({
      relatedEntityType: `\t${sampleRelatedEntityType}\n`
    }),
    "invalid_identity_key_shape"
  );
  assert.equal(
    validateOperationalIssueRelatedEntityTypeEvidence({
      relatedEntityType: "   "
    }),
    "invalid_identity_key_shape"
  );
});

test("assertOperationalIssueRelatedEntityId rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertOperationalIssueRelatedEntityId(null), null);
  assert.equal(
    assertOperationalIssueRelatedEntityId(sampleRelatedEntityId),
    sampleRelatedEntityId
  );
  assert.throws(
    () => assertOperationalIssueRelatedEntityId(`  ${sampleRelatedEntityId}  `),
    /related entity id must be unpadded/i
  );
  assert.throws(
    () => assertOperationalIssueRelatedEntityId(`\t${sampleRelatedEntityId}\n`),
    /related entity id must be unpadded/i
  );
  assert.throws(
    () => assertOperationalIssueRelatedEntityId("   "),
    /related entity id must be unpadded/i
  );
});

test("assertOperationalIssueRelatedEntityType rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertOperationalIssueRelatedEntityType(null), null);
  assert.equal(
    assertOperationalIssueRelatedEntityType(sampleRelatedEntityType),
    sampleRelatedEntityType
  );
  assert.throws(
    () =>
      assertOperationalIssueRelatedEntityType(
        `  ${sampleRelatedEntityType}  `
      ),
    /related entity type must be unpadded/i
  );
  assert.throws(
    () =>
      assertOperationalIssueRelatedEntityType(
        `\t${sampleRelatedEntityType}\n`
      ),
    /related entity type must be unpadded/i
  );
  assert.throws(
    () => assertOperationalIssueRelatedEntityType("   "),
    /related entity type must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT padded related-entity identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_operational_issue_related_entity_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.operational_issues[\s\S]*enforce_operational_issue_related_entity_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Operational issue related entity id must be unpadded/
  );
  assert.match(
    migration,
    /Operational issue related entity type must be unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function private\.capture_operational_activity/i
  );
  assert.doesNotMatch(
    migration,
    /on public\.purchase_recommendations/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_operational_issue_related_entity_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateOperationalIssueRelatedEntityIdEvidence/);
  assert.match(domain, /validateOperationalIssueRelatedEntityTypeEvidence/);
  assert.match(evidence, /invalid_identity_key_shape/);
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
  assert.equal(planned, 15);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /Operational issue related entity id must be unpadded/);
  assert.match(
    pgTap,
    /Operational issue related entity type must be unpadded/
  );
  assert.match(pgTap, /padded related_entity_id/);
  assert.match(pgTap, /tab\/newline-padded related_entity_id/);
  assert.match(pgTap, /trimmed related_entity_id/);
  assert.match(pgTap, /null related_entity_id/);
  assert.match(
    pgTap,
    /padded twin of an existing trimmed related_entity_id/
  );
  assert.match(pgTap, /whitespace-only related_entity_id/);
  assert.match(pgTap, /padded related_entity_type/);
  assert.match(pgTap, /tab\/newline-padded related_entity_type/);
  assert.match(pgTap, /trimmed related_entity_type/);
  assert.match(pgTap, /null related_entity_type/);
  assert.match(pgTap, /whitespace-only related_entity_type/);
});
