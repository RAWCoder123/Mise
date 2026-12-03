import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const migration = readFileSync(
  "supabase/migrations/20261203152000_mise_005c_rename_supplier_cntrl_locale_pin.sql",
  "utf8"
);
const pgTap = readFileSync(
  "supabase/tests/database/rename_supplier_cntrl_locale.test.sql",
  "utf8"
);

const ASSERTION_CALL_SITE =
  /^select (is|ok|throws_ok|lives_ok)\(/gm;

test("MISE-005C pins rename_supplier control admission to COLLATE C", () => {
  assert.match(
    migration,
    /create or replace function public\.rename_supplier\(/i
  );
  assert.match(
    migration,
    /\(coalesce\(p_display_name,\s*''\)\s+collate\s+"C"\)\s*~\s*'\[\[:cntrl:\]\]'/
  );
  assert.doesNotMatch(
    migration,
    /or coalesce\(p_display_name,\s*''\)\s*~\s*'\[\[:cntrl:\]\]'/
  );
  assert.match(
    migration,
    /grant execute on function public\.rename_supplier\(uuid, uuid, text\)\s+to authenticated/i
  );
});

test("MISE-005C pgTAP plan matches counted assertion call sites", () => {
  const assertionCount = [...pgTap.matchAll(ASSERTION_CALL_SITE)].length;
  assert.equal(assertionCount, 8);
  assert.match(pgTap, /select plan\(8\);/);
  assert.match(
    pgTap,
    /rename_supplier admission pins \[\[:cntrl:\]\] under COLLATE "C"/
  );
  assert.match(
    pgTap,
    /rename rejects ASCII tab under the C-locale control class/
  );
  assert.match(
    pgTap,
    /staff still cannot rename purchasing authority/
  );
});
