import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateSquareOauthFailedAtEvidence } from "../services/domain/squareOauthFailedAtEvidence";

const migrationPath =
  "supabase/migrations/20261210430000_square_oauth_failed_at_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/square_oauth_failed_at_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/squareOauthFailedAtEvidence.ts",
  "utf8"
);
const oauthMigration = readFileSync(
  "supabase/migrations/20260730210000_square_backend_oauth_sync.sql",
  "utf8"
);

test("validateSquareOauthFailedAtEvidence rejects failure_code without failed_at", () => {
  assert.equal(
    validateSquareOauthFailedAtEvidence({
      failedAt: null,
      failureCode: "provider_denied",
    }),
    "missing_failed_at"
  );
  assert.equal(
    validateSquareOauthFailedAtEvidence({
      failedAt: "   ",
      failureCode: "superseded",
    }),
    "missing_failed_at"
  );
  assert.equal(
    validateSquareOauthFailedAtEvidence({
      failedAt: "",
      failureCode: "provider_denied",
    }),
    "missing_failed_at"
  );
  assert.equal(
    validateSquareOauthFailedAtEvidence({
      failureCode: "provider_denied",
    }),
    "missing_failed_at"
  );
});

test("validateSquareOauthFailedAtEvidence accepts open/completed and stamped failures", () => {
  assert.equal(
    validateSquareOauthFailedAtEvidence({
      failedAt: null,
      failureCode: null,
    }),
    null
  );
  assert.equal(
    validateSquareOauthFailedAtEvidence({
      failedAt: null,
      failureCode: "   ",
    }),
    null
  );
  assert.equal(
    validateSquareOauthFailedAtEvidence({
      failedAt: null,
      failureCode: "",
    }),
    null
  );
  assert.equal(validateSquareOauthFailedAtEvidence({}), null);
  assert.equal(
    validateSquareOauthFailedAtEvidence({
      failedAt: "2026-12-09T15:00:00.000Z",
      failureCode: "provider_denied",
    }),
    null
  );
  assert.equal(
    validateSquareOauthFailedAtEvidence({
      failedAt: new Date("2026-12-09T15:00:00.000Z"),
      failureCode: "superseded",
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT failed_at guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_square_oauth_failed_at_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on private\.square_oauth_flows[\s\S]*enforce_square_oauth_failed_at_evidence/
  );
  assert.match(migration, /Square OAuth failure time is required/);
  assert.match(migration, /new\.failed_at is null/);
  assert.match(
    migration,
    /nullif\(btrim\(new\.failure_code\), ''\) is not null/
  );
  // No table-level NOT NULL / failure_code-implies-failed_at CHECK — tip stays
  // INSERT-only and preserves open/completed rows.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+failed_at\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}failure_code[\s\S]{0,120}failed_at\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_fail_square_oauth/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.service_fail_square_oauth/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_begin_square_oauth/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_square_oauth_failed_at_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_failed_at/);
  // Column stays nullable; begin writers INSERT open flows without evidence.
  assert.match(oauthMigration, /failed_at timestamptz,/);
  assert.match(
    oauthMigration,
    /insert into private\.square_oauth_flows \([\s\S]*expires_at/
  );
  assert.match(
    oauthMigration,
    /set failed_at = now\(\), failure_code = safe_code/
  );
});

test("pgTAP plan equals assertion call sites and covers failure_code insert plus UPDATE escape", () => {
  const planMatch = /select plan\((\d+)\);/.exec(pgTap);
  assert.ok(planMatch);
  const planned = Number(planMatch![1]);
  const assertionSites = [
    ...pgTap.matchAll(/^select (is|isnt|ok|matches|has_function)\(/gm),
  ].length;
  assert.equal(
    planned,
    assertionSites,
    "plan must be derived from assertion call sites, never from a passing run"
  );
  assert.equal(planned, 9);
  assert.match(pgTap, /Square OAuth failure time is required/);
  assert.match(pgTap, /failed_at/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
  // Soft-seq with #1657: completed fixture must carry claimed_at.
  assert.match(
    pgTap,
    /expires_at, completed_at, claimed_at[\s\S]*can mint completed_at without failure time/
  );
  // Soft-seq with Square OAuth failure_code padded: whitespace-only leave-alone
  // is owned by the padded tip (no longer unconstrained here).
  assert.match(pgTap, /Square OAuth failure code must be unpadded/);
  assert.match(
    pgTap,
    /whitespace-only failure_code is owned by padded tip/
  );
});
