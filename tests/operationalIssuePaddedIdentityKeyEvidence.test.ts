import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertOperationalIssueDedupeKey,
  validateOperationalIssueDedupeKeyEvidence
} from "../services/domain/operationalIssueIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261130220000_operational_issue_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/operational_issue_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/operationalIssueIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

test("validateOperationalIssueDedupeKeyEvidence rejects padded keys", () => {
  assert.equal(
    validateOperationalIssueDedupeKeyEvidence({
      dedupeKey: "inventory-risk:d0000000-0000-4000-8000-000000000013"
    }),
    null
  );
  assert.equal(
    validateOperationalIssueDedupeKeyEvidence({
      dedupeKey: "  inventory-risk:d0000000-0000-4000-8000-000000000013  "
    }),
    "invalid_dedupe_key_shape"
  );
  assert.equal(
    validateOperationalIssueDedupeKeyEvidence({
      dedupeKey: "\tinventory-risk:d0000000-0000-4000-8000-000000000013\n"
    }),
    "invalid_dedupe_key_shape"
  );
});

test("assertOperationalIssueDedupeKey rejects padded keys", () => {
  assert.throws(
    () =>
      assertOperationalIssueDedupeKey(
        "  inventory-risk:d0000000-0000-4000-8000-000000000013  "
      ),
    /dedupe key must be non-blank and unpadded/i
  );
});

test("assertOperationalIssueDedupeKey rejects tab/newline-padded keys", () => {
  assert.throws(
    () =>
      assertOperationalIssueDedupeKey(
        "\tinventory-risk:d0000000-0000-4000-8000-000000000013\n"
      ),
    /dedupe key must be non-blank and unpadded/i
  );
});

test("assertOperationalIssueDedupeKey accepts trimmed keys", () => {
  assert.equal(
    assertOperationalIssueDedupeKey(
      "inventory-risk:d0000000-0000-4000-8000-000000000013"
    ),
    "inventory-risk:d0000000-0000-4000-8000-000000000013"
  );
});

test("assertOperationalIssueDedupeKey still rejects blank/whitespace keys", () => {
  assert.throws(
    () => assertOperationalIssueDedupeKey("   "),
    /require a dedupe key/i
  );
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_operational_issue_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.operational_issues[\s\S]*enforce_operational_issue_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Operational issue dedupe key must be non-blank and unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function private\.capture_operational_activity/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.upsert_operational_issue/i
  );
  assert.doesNotMatch(
    migration,
    /on public\.purchase_recommendations/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_operational_issue_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateOperationalIssueDedupeKeyEvidence/);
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
    /Operational issue dedupe key must be non-blank and unpadded/
  );
  assert.match(pgTap, /padded dedupe_key/);
  assert.match(pgTap, /tab\/newline-padded dedupe_key/);
  assert.match(pgTap, /trimmed identity keys/);
  assert.match(pgTap, /padded twin of an existing trimmed key/);
});
