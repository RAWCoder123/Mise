import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertSquareMerchantId,
  validateSquareMerchantIdEvidence
} from "../services/domain/squareMerchantIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201100000_square_merchant_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/square_merchant_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/squareMerchantIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleMerchantId = "MLXXXXPADDEDIDENTITY01";

test("validateSquareMerchantIdEvidence rejects padded keys", () => {
  assert.equal(
    validateSquareMerchantIdEvidence({ merchantId: sampleMerchantId }),
    null
  );
  assert.equal(
    validateSquareMerchantIdEvidence({
      merchantId: `  ${sampleMerchantId}  `
    }),
    "invalid_merchant_id_shape"
  );
  assert.equal(
    validateSquareMerchantIdEvidence({
      merchantId: `\t${sampleMerchantId}\n`
    }),
    "invalid_merchant_id_shape"
  );
  assert.equal(
    validateSquareMerchantIdEvidence({ merchantId: "      " }),
    "invalid_merchant_id_shape"
  );
});

test("assertSquareMerchantId rejects padded keys and accepts trimmed", () => {
  assert.equal(assertSquareMerchantId(sampleMerchantId), sampleMerchantId);
  assert.throws(
    () => assertSquareMerchantId(`  ${sampleMerchantId}  `),
    /merchant id must be unpadded/i
  );
  assert.throws(
    () => assertSquareMerchantId(`\t${sampleMerchantId}\n`),
    /merchant id must be unpadded/i
  );
  assert.throws(
    () => assertSquareMerchantId("      "),
    /merchant id must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_square_merchant_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on private\.square_credentials[\s\S]*enforce_square_merchant_padded_identity_key_evidence/
  );
  assert.match(migration, /Square credential merchant id must be unpadded/);
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_complete_square_oauth/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_resolve_square_webhook_merchant/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_square_merchant_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateSquareMerchantIdEvidence/);
  assert.match(evidence, /invalid_merchant_id_shape/);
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
  assert.equal(planned, 10);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /Square credential merchant id must be unpadded/);
  assert.match(pgTap, /padded merchant_id/);
  assert.match(pgTap, /tab\/newline-padded merchant_id/);
  assert.match(pgTap, /trimmed merchant_id/);
  assert.match(pgTap, /padded twin of an existing trimmed merchant_id/);
  assert.match(pgTap, /whitespace-only merchant_id/);
  assert.match(pgTap, /direct update rejects padded merchant_id/);
  assert.match(pgTap, /direct update accepts trimmed merchant_id/);
});
