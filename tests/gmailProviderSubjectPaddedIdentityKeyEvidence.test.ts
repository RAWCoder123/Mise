import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  assertGmailProviderSubject,
  validateGmailProviderSubjectEvidence
} from "../services/domain/gmailProviderSubjectIdentityKeyEvidence";

const migrationPath =
  "supabase/migrations/20261201150000_gmail_provider_subject_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/gmail_provider_subject_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync(
  "services/domain/gmailProviderSubjectIdentityKeyEvidence.ts",
  "utf8"
);
const evidence = domain;

const sampleProviderSubject = "108000000000000000001";

test("validateGmailProviderSubjectEvidence rejects padded keys", () => {
  assert.equal(
    validateGmailProviderSubjectEvidence({
      providerSubject: sampleProviderSubject
    }),
    null
  );
  assert.equal(
    validateGmailProviderSubjectEvidence({
      providerSubject: `  ${sampleProviderSubject}  `
    }),
    "invalid_provider_subject_shape"
  );
  assert.equal(
    validateGmailProviderSubjectEvidence({
      providerSubject: `\t${sampleProviderSubject}\n`
    }),
    "invalid_provider_subject_shape"
  );
  assert.equal(
    validateGmailProviderSubjectEvidence({ providerSubject: "      " }),
    "invalid_provider_subject_shape"
  );
});

test("assertGmailProviderSubject rejects padded keys and accepts trimmed", () => {
  assert.equal(
    assertGmailProviderSubject(sampleProviderSubject),
    sampleProviderSubject
  );
  assert.throws(
    () => assertGmailProviderSubject(`  ${sampleProviderSubject}  `),
    /provider subject must be unpadded/i
  );
  assert.throws(
    () => assertGmailProviderSubject(`\t${sampleProviderSubject}\n`),
    /provider subject must be unpadded/i
  );
  assert.throws(
    () => assertGmailProviderSubject("      "),
    /provider subject must be unpadded/i
  );
});

test("additive migration pins the BEFORE INSERT OR UPDATE padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_gmail_provider_subject_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert or update on private\.gmail_credentials[\s\S]*enforce_gmail_provider_subject_padded_identity_key_evidence/
  );
  assert.match(migration, /Gmail credential provider subject must be unpadded/);
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_complete_gmail_oauth/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.complete_gmail_oauth/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_gmail_provider_subject_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateGmailProviderSubjectEvidence/);
  assert.match(evidence, /invalid_provider_subject_shape/);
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
  assert.match(pgTap, /Gmail credential provider subject must be unpadded/);
  assert.match(pgTap, /padded provider_subject/);
  assert.match(pgTap, /tab\/newline-padded provider_subject/);
  assert.match(pgTap, /trimmed provider_subject/);
  assert.match(pgTap, /padded twin of an existing trimmed provider_subject/);
  assert.match(pgTap, /whitespace-only provider_subject/);
  assert.match(pgTap, /direct update rejects padded provider_subject/);
  assert.match(pgTap, /direct update accepts trimmed provider_subject/);
});
