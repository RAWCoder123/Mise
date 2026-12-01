import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertSupplierEmailDeliveryProviderMessageId,
  validateSupplierEmailDeliveryProviderMessageIdEvidence
} from "../services/domain/supplierEmailDeliveryProviderMessageIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201080000_supplier_email_delivery_provider_message_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/supplier_email_delivery_provider_message_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/supplierEmailDeliveryProviderMessageIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleProviderMessageId = "gmail-delivery-msg-1";

test("validateSupplierEmailDeliveryProviderMessageIdEvidence rejects padded keys", () => {
  assert.equal(
    validateSupplierEmailDeliveryProviderMessageIdEvidence({
      providerMessageId: sampleProviderMessageId
    }),
    null
  );
  assert.equal(
    validateSupplierEmailDeliveryProviderMessageIdEvidence({
      providerMessageId: null
    }),
    null
  );
  assert.equal(
    validateSupplierEmailDeliveryProviderMessageIdEvidence({
      providerMessageId: `  ${sampleProviderMessageId}  `
    }),
    "invalid_provider_message_id_shape"
  );
  assert.equal(
    validateSupplierEmailDeliveryProviderMessageIdEvidence({
      providerMessageId: `\t${sampleProviderMessageId}\n`
    }),
    "invalid_provider_message_id_shape"
  );
  assert.equal(
    validateSupplierEmailDeliveryProviderMessageIdEvidence({
      providerMessageId: "   "
    }),
    "invalid_provider_message_id_shape"
  );
});

test("assertSupplierEmailDeliveryProviderMessageId rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertSupplierEmailDeliveryProviderMessageId(null), null);
  assert.equal(
    assertSupplierEmailDeliveryProviderMessageId(sampleProviderMessageId),
    sampleProviderMessageId
  );
  assert.throws(
    () =>
      assertSupplierEmailDeliveryProviderMessageId(
        `  ${sampleProviderMessageId}  `
      ),
    /provider message id must be unpadded/i
  );
  assert.throws(
    () =>
      assertSupplierEmailDeliveryProviderMessageId(
        `\t${sampleProviderMessageId}\n`
      ),
    /provider message id must be unpadded/i
  );
  assert.throws(
    () => assertSupplierEmailDeliveryProviderMessageId("   "),
    /provider message id must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_supplier_email_delivery_provider_message_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on private\.supplier_email_deliveries[\s\S]*enforce_supplier_email_delivery_provider_message_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Supplier email delivery provider message id must be unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_complete_supplier_email_send/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_claim_supplier_email_send/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_supplier_email_delivery_provider_message_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateSupplierEmailDeliveryProviderMessageIdEvidence/);
  assert.match(evidence, /invalid_provider_message_id_shape/);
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
    /Supplier email delivery provider message id must be unpadded/
  );
  assert.match(pgTap, /padded provider_message_id/);
  assert.match(pgTap, /tab\/newline-padded provider_message_id/);
  assert.match(pgTap, /trimmed provider_message_id/);
  assert.match(pgTap, /null provider_message_id/);
  assert.match(pgTap, /padded twin of an existing trimmed provider_message_id/);
  assert.match(pgTap, /whitespace-only provider_message_id/);
  assert.match(pgTap, /direct update rejects padded provider_message_id/);
  assert.match(pgTap, /direct update accepts trimmed provider_message_id/);
});
