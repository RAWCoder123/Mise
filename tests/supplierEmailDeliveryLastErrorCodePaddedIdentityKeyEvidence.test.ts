import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertSupplierEmailDeliveryLastErrorCode,
  validateSupplierEmailDeliveryLastErrorCodeEvidence
} from "../services/domain/supplierEmailDeliveryLastErrorCodeIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261202020000_supplier_email_delivery_last_error_code_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/supplier_email_delivery_last_error_code_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/supplierEmailDeliveryLastErrorCodeIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleErrorCode = "stale_send_claim";

test("validateSupplierEmailDeliveryLastErrorCodeEvidence rejects padded keys", () => {
  assert.equal(
    validateSupplierEmailDeliveryLastErrorCodeEvidence({
      lastErrorCode: sampleErrorCode
    }),
    null
  );
  assert.equal(
    validateSupplierEmailDeliveryLastErrorCodeEvidence({
      lastErrorCode: null
    }),
    null
  );
  assert.equal(
    validateSupplierEmailDeliveryLastErrorCodeEvidence({
      lastErrorCode: `  ${sampleErrorCode}  `
    }),
    "invalid_error_code_shape"
  );
  assert.equal(
    validateSupplierEmailDeliveryLastErrorCodeEvidence({
      lastErrorCode: `\t${sampleErrorCode}\n`
    }),
    "invalid_error_code_shape"
  );
  assert.equal(
    validateSupplierEmailDeliveryLastErrorCodeEvidence({
      lastErrorCode: "   "
    }),
    "invalid_error_code_shape"
  );
});

test("assertSupplierEmailDeliveryLastErrorCode rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertSupplierEmailDeliveryLastErrorCode(null), null);
  assert.equal(
    assertSupplierEmailDeliveryLastErrorCode(sampleErrorCode),
    sampleErrorCode
  );
  assert.throws(
    () => assertSupplierEmailDeliveryLastErrorCode(`  ${sampleErrorCode}  `),
    /last error code must be unpadded/i
  );
  assert.throws(
    () => assertSupplierEmailDeliveryLastErrorCode(`\t${sampleErrorCode}\n`),
    /last error code must be unpadded/i
  );
  assert.throws(
    () => assertSupplierEmailDeliveryLastErrorCode("   "),
    /last error code must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_supplier_email_delivery_last_error_code_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on private\.supplier_email_deliveries[\s\S]*enforce_supplier_email_delivery_last_error_code_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Supplier email delivery last error code must be unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function private\.gmail_safe_error_code/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_fail_supplier_email_send/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_complete_supplier_email_send/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_supplier_email_delivery_last_error_code_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateSupplierEmailDeliveryLastErrorCodeEvidence/);
  assert.match(evidence, /invalid_error_code_shape/);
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
  assert.match(
    pgTap,
    /Supplier email delivery last error code must be unpadded/
  );
  assert.match(pgTap, /padded last_error_code/);
  assert.match(pgTap, /tab\/newline-padded last_error_code/);
  assert.match(pgTap, /trimmed last_error_code/);
  assert.match(pgTap, /null last_error_code/);
  assert.match(pgTap, /padded twin of an existing trimmed last_error_code/);
  assert.match(pgTap, /whitespace-only last_error_code/);
  assert.match(pgTap, /direct update rejects padded last_error_code/);
  assert.match(pgTap, /direct update accepts trimmed last_error_code/);
});
