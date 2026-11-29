import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import { validateOutreachMessageOpenaiModelEvidence } from "../services/domain/outreachMessageOpenaiModelEvidence";

const migrationPath =
  "supabase/migrations/20261129160000_outreach_message_openai_model_evidence.sql";
const migration = readFileSync(migrationPath, "utf8");
const pgTap = readFileSync(
  "supabase/tests/database/outreach_message_openai_model_evidence.test.sql",
  "utf8"
);
const evidence = readFileSync(
  "services/domain/outreachMessageOpenaiModelEvidence.ts",
  "utf8"
);
const outreachMigration = readFileSync(
  "supabase/migrations/20260718010000_outreach_agent.sql",
  "utf8"
);
const outreachAgent = readFileSync(
  "supabase/functions/outreach-agent/index.ts",
  "utf8"
);

test("validateOutreachMessageOpenaiModelEvidence rejects openai without model_name", () => {
  assert.equal(
    validateOutreachMessageOpenaiModelEvidence({
      generationProvider: "openai",
      modelName: null,
    }),
    "missing_model_name"
  );
  assert.equal(
    validateOutreachMessageOpenaiModelEvidence({
      generationProvider: "openai",
      modelName: "   ",
    }),
    "missing_model_name"
  );
  assert.equal(
    validateOutreachMessageOpenaiModelEvidence({
      generationProvider: "openai",
      modelName: "",
    }),
    "missing_model_name"
  );
  assert.equal(
    validateOutreachMessageOpenaiModelEvidence({
      generationProvider: "openai",
    }),
    "missing_model_name"
  );
});

test("validateOutreachMessageOpenaiModelEvidence accepts fallback and stamped openai rows", () => {
  assert.equal(
    validateOutreachMessageOpenaiModelEvidence({
      generationProvider: "deterministic_fallback",
      modelName: null,
    }),
    null
  );
  assert.equal(
    validateOutreachMessageOpenaiModelEvidence({
      generationProvider: "deterministic_fallback",
      modelName: "ignored",
    }),
    null
  );
  assert.equal(
    validateOutreachMessageOpenaiModelEvidence({
      generationProvider: "openai",
      modelName: "gpt-5.6",
    }),
    null
  );
  assert.equal(validateOutreachMessageOpenaiModelEvidence({}), null);
  assert.equal(
    validateOutreachMessageOpenaiModelEvidence({
      generationProvider: null,
      modelName: null,
    }),
    null
  );
});

test("additive migration pins the BEFORE INSERT openai-model guard without a NOT NULL CHECK", () => {
  assert.match(
    migration,
    /create or replace function private\.enforce_outreach_message_openai_model_evidence\(\)/
  );
  assert.match(
    migration,
    /before insert on public\.outreach_messages[\s\S]*enforce_outreach_message_openai_model_evidence/
  );
  assert.match(
    migration,
    /Outreach message OpenAI model evidence is required/
  );
  assert.match(migration, /new\.generation_provider = 'openai'/);
  assert.match(
    migration,
    /nullif\(btrim\(new\.model_name\), ''\) is null/
  );
  // No table-level NOT NULL / provider-implies-model CHECK — tip stays
  // INSERT-only and preserves deterministic_fallback rows.
  assert.doesNotMatch(
    migration,
    /alter\s+column\s+model_name\s+set\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /add\s+constraint\s+\w*[\s\S]{0,200}generation_provider\s*=\s*'openai'[\s\S]{0,120}model_name\s+is\s+not\s+null/i
  );
  assert.doesNotMatch(
    migration,
    /create or replace function private\.service_claim_outreach/i
  );
  assert.doesNotMatch(
    migration,
    /from\("outreach_messages"\)[\s\S]{0,80}\.insert/i
  );
  assert.match(
    migration,
    /revoke all on function private\.enforce_outreach_message_openai_model_evidence\(\)[\s\S]*service_role/
  );
  assert.match(evidence, /missing_model_name/);
  // Column stays nullable; deterministic_fallback writers INSERT without model.
  assert.match(outreachMigration, /model_name text,/);
  assert.match(
    outreachMigration,
    /generation_provider text not null check \(generation_provider in \('openai', 'deterministic_fallback'\)\)/
  );
  // Hosted writer already stamps model for openai and null for fallback.
  assert.match(outreachAgent, /generation_provider:\s*generated\.provider/);
  assert.match(outreachAgent, /model_name:\s*generated\.model/);
  assert.match(
    outreachAgent,
    /provider:\s*"deterministic_fallback"[\s\S]{0,80}model:\s*null/
  );
});

test("pgTAP plan equals assertion call sites and covers null openai insert plus UPDATE escape", () => {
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
  assert.equal(planned, 8);
  assert.match(pgTap, /Outreach message OpenAI model evidence is required/);
  assert.match(pgTap, /generation_provider[\s\S]{0,40}'openai'/);
  assert.match(pgTap, /INSERT-only tip/);
  assert.match(pgTap, /pg_temp\.error_of/);
});
