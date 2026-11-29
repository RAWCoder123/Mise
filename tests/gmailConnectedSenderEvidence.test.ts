import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateGmailConnectedSenderEvidence } from "../services/domain/gmailConnectedSenderEvidence";

const migrationPath =
  "supabase/migrations/20261129020000_gmail_connected_sender_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/gmail_connected_sender_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/gmailConnectedSenderEvidence.ts",
  "utf8"
);
const emailScaffolding = readFileSync(
  "supabase/migrations/20260622053735_email_scaffolding.sql",
  "utf8"
);
const gmailOauth = readFileSync(
  "supabase/migrations/20260719062148_gmail_backend_oauth_delivery.sql",
  "utf8"
);

test("validateGmailConnectedSenderEvidence rejects connected without sender", () => {
  assert.equal(
    validateGmailConnectedSenderEvidence({
      status: "connected",
      senderEmail: null,
    }),
    "missing_sender_email"
  );
  assert.equal(
    validateGmailConnectedSenderEvidence({
      status: "connected",
      senderEmail: "   ",
    }),
    "missing_sender_email"
  );
  assert.equal(
    validateGmailConnectedSenderEvidence({
      status: "connected",
      senderEmail: "",
    }),
    "missing_sender_email"
  );
  assert.equal(
    validateGmailConnectedSenderEvidence({
      status: "connected",
    }),
    "missing_sender_email"
  );
});

test("validateGmailConnectedSenderEvidence accepts non-connected and stamped connected", () => {
  assert.equal(
    validateGmailConnectedSenderEvidence({
      status: "not_connected",
      senderEmail: null,
    }),
    null
  );
  assert.equal(
    validateGmailConnectedSenderEvidence({
      status: "needs_reauth",
      senderEmail: null,
    }),
    null
  );
  assert.equal(
    validateGmailConnectedSenderEvidence({
      status: "restricted",
      senderEmail: "",
    }),
    null
  );
  assert.equal(validateGmailConnectedSenderEvidence({}), null);
  assert.equal(
    validateGmailConnectedSenderEvidence({
      status: "connected",
      senderEmail: "orders@mise.test",
    }),
    null
  );
  assert.equal(
    validateGmailConnectedSenderEvidence({
      status: "connected",
      senderEmail: "  orders@mise.test  ",
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT sender guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_gmail_connected_sender_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.restaurant_email_connections[\s\S]*enforce_gmail_connected_sender_evidence/
  );
  assert.match(migration, /Gmail connected sender email is required/);
  assert.match(migration, /new\.status = 'connected'/);
  assert.match(
    migration,
    /nullif\(btrim\(new\.sender_email\), ''\) is null/
  );
  // No table-level NOT NULL / connected-implies-sender CHECK — tip stays
  // INSERT-only and preserves non-connected rows and connected UPDATEs.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+sender_email\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}connected[\s\S]{0,120}sender_email/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_complete_gmail_oauth/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function public\.service_complete_gmail_oauth/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_fail_gmail_oauth/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_gmail_connected_sender_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_sender_email/);
  // Column stays nullable; non-connected writers INSERT without sender.
  assert.match(emailScaffolding, /sender_email text,/);
  assert.match(
    gmailOauth,
    /'gmail', 'connected', normalized_email/
  );
  assert.match(
    gmailOauth,
    /'gmail', p_connection_status, null, null/
  );
});

test("pgTAP plan equals assertion call sites and covers connected insert plus UPDATE escape", () => {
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
  assert.match(pgTap, /Gmail connected sender email is required/);
  assert.match(pgTap, /sender_email/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
});
