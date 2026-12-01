import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertSupplierEmailDeliveryRfcMessageId,
  validateSupplierEmailDeliveryRfcMessageIdEvidence
} from "../services/domain/supplierEmailDeliveryRfcMessageIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201090000_supplier_email_delivery_rfc_message_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/supplier_email_delivery_rfc_message_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/supplierEmailDeliveryRfcMessageIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleRfcMessageId = "<rfc-delivery-1@mise.test>";

test("validateSupplierEmailDeliveryRfcMessageIdEvidence rejects padded keys", () => {
  assert.equal(
    validateSupplierEmailDeliveryRfcMessageIdEvidence({
      rfcMessageId: sampleRfcMessageId
    }),
    null
  );
  assert.equal(
    validateSupplierEmailDeliveryRfcMessageIdEvidence({
      rfcMessageId: `  ${sampleRfcMessageId}  `
    }),
    "invalid_rfc_message_id_shape"
  );
  assert.equal(
    validateSupplierEmailDeliveryRfcMessageIdEvidence({
      rfcMessageId: `\t${sampleRfcMessageId}\n`
    }),
    "invalid_rfc_message_id_shape"
  );
  assert.equal(
    validateSupplierEmailDeliveryRfcMessageIdEvidence({
      rfcMessageId: "      "
    }),
    "invalid_rfc_message_id_shape"
  );
});

test("assertSupplierEmailDeliveryRfcMessageId rejects padded keys and accepts trimmed", () => {
  assert.equal(
    assertSupplierEmailDeliveryRfcMessageId(sampleRfcMessageId),
    sampleRfcMessageId
  );
  assert.throws(
    () =>
      assertSupplierEmailDeliveryRfcMessageId(`  ${sampleRfcMessageId}  `),
    /RFC message id must be unpadded/i
  );
  assert.throws(
    () =>
      assertSupplierEmailDeliveryRfcMessageId(`\t${sampleRfcMessageId}\n`),
    /RFC message id must be unpadded/i
  );
  assert.throws(
    () => assertSupplierEmailDeliveryRfcMessageId("      "),
    /RFC message id must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_supplier_email_delivery_rfc_message_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on private\.supplier_email_deliveries[\s\S]*enforce_supplier_email_delivery_rfc_message_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Supplier email delivery RFC message id must be unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_claim_supplier_email_send/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_complete_supplier_email_send/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_supplier_email_delivery_rfc_message_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateSupplierEmailDeliveryRfcMessageIdEvidence/);
  assert.match(evidence, /invalid_rfc_message_id_shape/);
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
  assert.match(
    pgTap,
    /Supplier email delivery RFC message id must be unpadded/
  );
  assert.match(pgTap, /padded rfc_message_id/);
  assert.match(pgTap, /tab\/newline-padded rfc_message_id/);
  assert.match(pgTap, /trimmed rfc_message_id/);
  assert.match(pgTap, /padded twin of an existing trimmed rfc_message_id/);
  assert.match(pgTap, /whitespace-only rfc_message_id/);
  assert.match(pgTap, /direct update rejects padded rfc_message_id/);
  assert.match(pgTap, /direct update accepts trimmed rfc_message_id/);
});
