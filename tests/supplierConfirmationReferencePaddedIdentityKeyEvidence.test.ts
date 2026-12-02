import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertSupplierConfirmationReference,
  validateSupplierConfirmationReferenceEvidence
} from "../services/domain/supplierConfirmationReferenceIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261202080000_supplier_confirmation_reference_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/supplier_confirmation_reference_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/supplierConfirmationReferenceIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleConfirmationReference = "square-confirmation-ok-1";

test("validateSupplierConfirmationReferenceEvidence rejects padded keys", () => {
  assert.equal(
    validateSupplierConfirmationReferenceEvidence({
      confirmationReference: sampleConfirmationReference
    }),
    null
  );
  assert.equal(
    validateSupplierConfirmationReferenceEvidence({
      confirmationReference: null
    }),
    null
  );
  assert.equal(
    validateSupplierConfirmationReferenceEvidence({
      confirmationReference: `  ${sampleConfirmationReference}  `
    }),
    "invalid_identity_key_shape"
  );
  assert.equal(
    validateSupplierConfirmationReferenceEvidence({
      confirmationReference: `\t${sampleConfirmationReference}\n`
    }),
    "invalid_identity_key_shape"
  );
  assert.equal(
    validateSupplierConfirmationReferenceEvidence({
      confirmationReference: "   "
    }),
    "invalid_identity_key_shape"
  );
});

test("assertSupplierConfirmationReference rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertSupplierConfirmationReference(null), null);
  assert.equal(
    assertSupplierConfirmationReference(sampleConfirmationReference),
    sampleConfirmationReference
  );
  assert.throws(
    () =>
      assertSupplierConfirmationReference(
        `  ${sampleConfirmationReference}  `
      ),
    /confirmation reference must be unpadded/i
  );
  assert.throws(
    () =>
      assertSupplierConfirmationReference(
        `\t${sampleConfirmationReference}\n`
      ),
    /confirmation reference must be unpadded/i
  );
  assert.throws(
    () => assertSupplierConfirmationReference("   "),
    /confirmation reference must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT padded confirmation_reference guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_supplier_confirmation_reference_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.supplier_order_confirmations[\s\S]*enforce_supplier_confirmation_reference_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Supplier confirmation reference must be unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function public\.service_record_supplier_confirmation/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_record_supplier_confirmation/i
  );
  assert.doesNotMatch(migration, /idempotency_key <> btrim/i);
  assert.match(
    migration,
    /revoke all on function private\.enforce_supplier_confirmation_reference_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateSupplierConfirmationReferenceEvidence/);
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
  assert.equal(planned, 11);
  assert.match(pgTap, /pg_temp\.error_of/);
  assert.match(pgTap, /Supplier confirmation reference must be unpadded/);
  assert.match(pgTap, /padded confirmation_reference/);
  assert.match(pgTap, /tab\/newline-padded confirmation_reference/);
  assert.match(pgTap, /trimmed confirmation_reference/);
  assert.match(pgTap, /null confirmation_reference/);
  assert.match(pgTap, /RPC padded confirmation_reference still trims/);
  assert.match(
    pgTap,
    /padded twin of an existing trimmed confirmation_reference/
  );
  assert.match(pgTap, /whitespace-only confirmation_reference/);
});
