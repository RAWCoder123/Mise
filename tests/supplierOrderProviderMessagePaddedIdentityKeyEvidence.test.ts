import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertSupplierOrderProviderMessageId,
  validateSupplierOrderProviderMessageIdEvidence
} from "../services/domain/supplierOrderProviderMessageIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201070000_supplier_order_provider_message_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/supplier_order_provider_message_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/supplierOrderProviderMessageIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleProviderMessageId = "gmail-msg-order-1";

test("validateSupplierOrderProviderMessageIdEvidence rejects padded keys", () => {
  assert.equal(
    validateSupplierOrderProviderMessageIdEvidence({
      providerMessageId: sampleProviderMessageId
    }),
    null
  );
  assert.equal(
    validateSupplierOrderProviderMessageIdEvidence({
      providerMessageId: null
    }),
    null
  );
  assert.equal(
    validateSupplierOrderProviderMessageIdEvidence({
      providerMessageId: `  ${sampleProviderMessageId}  `
    }),
    "invalid_provider_message_id_shape"
  );
  assert.equal(
    validateSupplierOrderProviderMessageIdEvidence({
      providerMessageId: `\t${sampleProviderMessageId}\n`
    }),
    "invalid_provider_message_id_shape"
  );
  assert.equal(
    validateSupplierOrderProviderMessageIdEvidence({
      providerMessageId: "   "
    }),
    "invalid_provider_message_id_shape"
  );
});

test("assertSupplierOrderProviderMessageId rejects padded keys and accepts null/trimmed", () => {
  assert.equal(assertSupplierOrderProviderMessageId(null), null);
  assert.equal(
    assertSupplierOrderProviderMessageId(sampleProviderMessageId),
    sampleProviderMessageId
  );
  assert.throws(
    () => assertSupplierOrderProviderMessageId(`  ${sampleProviderMessageId}  `),
    /provider message id must be unpadded/i
  );
  assert.throws(
    () => assertSupplierOrderProviderMessageId(`\t${sampleProviderMessageId}\n`),
    /provider message id must be unpadded/i
  );
  assert.throws(
    () => assertSupplierOrderProviderMessageId("   "),
    /provider message id must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_supplier_order_provider_message_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on public\.supplier_orders[\s\S]*enforce_supplier_order_provider_message_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Supplier order provider message id must be unpadded/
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
    /revoke all on function private\.enforce_supplier_order_provider_message_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateSupplierOrderProviderMessageIdEvidence/);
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
  assert.match(pgTap, /Supplier order provider message id must be unpadded/);
  assert.match(pgTap, /padded provider_message_id/);
  assert.match(pgTap, /tab\/newline-padded provider_message_id/);
  assert.match(pgTap, /trimmed provider_message_id/);
  assert.match(pgTap, /null provider_message_id/);
  assert.match(pgTap, /padded twin of an existing trimmed provider_message_id/);
  assert.match(pgTap, /whitespace-only provider_message_id/);
  assert.match(pgTap, /direct update rejects padded provider_message_id/);
  assert.match(pgTap, /direct update accepts trimmed provider_message_id/);
});
