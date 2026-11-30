import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  validateFindingDecisionClientEventIdEvidence,
  validateFindingDecisionIdempotencyKeyEvidence
} from "../services/domain/findingDecisionIdentityKeyEvidence";
import { normalizeOperationalFindingDecisionInput } from "../services/domain/operationalFindingDecisions";
import type { OperationalFinding } from "../services/domain/operationalFindings";

const migrationPath =
  "supabase/migrations/20261130160000_finding_decision_padded_identity_key_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/finding_decision_padded_identity_key_evidence.test.sql",
  "utf8"
);
const domain = readFileSync("services/domain/operationalFindingDecisions.ts", "utf8");
const evidence = readFileSync(
  "services/domain/findingDecisionIdentityKeyEvidence.ts",
  "utf8"
);

const restaurantId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";

const finding: OperationalFinding = {
  id: "finding:inventory:onions",
  restaurantId,
  category: "inventory",
  severity: "warning",
  priority: "now",
  title: "Onions below reorder",
  explanation: "Projected coverage is under two days.",
  confidence: {
    score: 0.8,
    rationale: "Recent count plus sales velocity."
  },
  evidence: [
    {
      type: "inventory_item",
      id: "item:onions",
      observedAt: "2026-07-28T11:55:00.000Z",
      summary: "Onions projected at 4 lb"
    }
  ],
  affectedWorkflow: "inventory_and_ordering",
  recommendedAction: "Order 20 lb onions.",
  sourceWindow: {
    start: "2026-07-21T00:00:00.000Z",
    end: "2026-07-28T12:00:00.000Z"
  },
  generatedAt: "2026-07-28T12:00:00.000Z",
  freshness: {
    state: "fresh",
    asOf: "2026-07-28T12:00:00.000Z",
    staleAfter: "2026-07-30T12:00:00.000Z",
    missingData: []
  },
  managerFeedback: {
    state: "unreviewed",
    decisionId: null,
    recordedAt: null,
    effectiveRecommendedAction: "Order 20 lb onions."
  },
  policyVersion: "beta-findings-v1"
};

function input(overrides: Record<string, unknown> = {}) {
  return {
    restaurantId,
    finding,
    decisionType: "approved" as const,
    clientEventId: "device-a:finding-decision-1",
    idempotencyKey: "finding-decision:device-a:1",
    ...overrides
  };
}

test("validateFindingDecisionClientEventIdEvidence rejects padded client event ids", () => {
  assert.equal(
    validateFindingDecisionClientEventIdEvidence({
      clientEventId: "client-event-ok"
    }),
    null
  );
  assert.equal(
    validateFindingDecisionClientEventIdEvidence({
      clientEventId: "  client-event-ok  "
    }),
    "invalid_client_event_id_shape"
  );
  assert.equal(
    validateFindingDecisionClientEventIdEvidence({
      clientEventId: "\tclient-event-ok\n"
    }),
    "invalid_client_event_id_shape"
  );
});

test("validateFindingDecisionIdempotencyKeyEvidence rejects padded keys", () => {
  assert.equal(
    validateFindingDecisionIdempotencyKeyEvidence({
      idempotencyKey: "finding-decision:client-ok"
    }),
    null
  );
  assert.equal(
    validateFindingDecisionIdempotencyKeyEvidence({
      idempotencyKey: "  finding-decision:client-ok  "
    }),
    "invalid_idempotency_key_shape"
  );
});

test("normalizeOperationalFindingDecisionInput rejects padded client event ids", () => {
  assert.throws(
    () =>
      normalizeOperationalFindingDecisionInput(
        input({ clientEventId: "  client-padded-1  " })
      ),
    /client event id must be non-blank and unpadded/i
  );
});

test("normalizeOperationalFindingDecisionInput rejects padded idempotency keys", () => {
  assert.throws(
    () =>
      normalizeOperationalFindingDecisionInput(
        input({ idempotencyKey: "  finding-decision:client-padded-1  " })
      ),
    /idempotency key must be non-blank and unpadded/i
  );
});

test("normalizeOperationalFindingDecisionInput accepts trimmed identity keys", () => {
  const normalized = normalizeOperationalFindingDecisionInput(input());
  assert.equal(normalized.clientEventId, "device-a:finding-decision-1");
  assert.equal(normalized.idempotencyKey, "finding-decision:device-a:1");
});

test("additive migration pins the BEFORE INSERT padded identity key guard", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_finding_decision_padded_identity_key_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.operational_finding_decisions[\s\S]*enforce_finding_decision_padded_identity_key_evidence/
  );
  assert.match(
    migration,
    /Finding decision client event id must be non-blank and unpadded/
  );
  assert.match(
    migration,
    /Finding decision idempotency key must be non-blank and unpadded/
  );
  assert.match(migration, /not valid/i);
  assert.doesNotMatch(
    migration,
    /create or replace function public\.record_operational_finding_decision/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_finding_decision_padded_identity_key_evidence\(\)[\s\S]*service_role/
  );
  assert.match(domain, /validateFindingDecisionClientEventIdEvidence/);
  assert.match(domain, /validateFindingDecisionIdempotencyKeyEvidence/);
  assert.match(evidence, /invalid_client_event_id_shape/);
  assert.match(evidence, /invalid_idempotency_key_shape/);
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
    /Finding decision client event id must be non-blank and unpadded/
  );
  assert.match(
    pgTap,
    /Finding decision idempotency key must be non-blank and unpadded/
  );
  assert.match(pgTap, /padded client_event_id/);
  assert.match(pgTap, /padded idempotency_key/);
  assert.match(pgTap, /tab\/newline-padded client_event_id/);
  assert.match(pgTap, /RPC padded identity keys still trim/);
  assert.match(pgTap, /trimmed identity keys/);
});
