# Soft-seq: Fix count-session pgTAP privileges and withTimeout settle proofs

Date: 2026-12-30 (cron automation)
Alone-OK / main tip superseded: **#1456** (ready invent; also supersedes drafts **#1430** / **#1183**)
Stacked on tip: **#1933** @ `3b527f5f` (`cursor/mise-cupful-alias-standard-units-soft-seq-ready`)

## Problem

Two inherited verification defects kept local security/test gates dishonest:

1. `supabase/tests/database/inventory_count_sessions.test.sql` called
   `function_privs_are(...)`, which is unavailable on the supported local pgTAP
   build. The file planned 8 assertions but aborted after the portable ones,
   leaving `npm run supabase:test` red for an environmental helper mismatch
   rather than an authorization defect. STATE.md recorded this as an inherited
   baseline failure through MISE-004A.

2. Production `withTimeout` unrefs its timer so hung recalculation cycles cannot
   pin a worker. Under `node:test`, that unref drained the event loop before the
   hung-cycle proof fired, cancelling sibling recalculation proofs
   (`cancelledByParent`).

## Soft-seq

- Cherry-pick of `ff962330` (ready invent #1456) onto tip #1933
- Soft contested: tip `tests/security.test.ts` already asserts count-session
  source authority (`20261105220000_inventory_count_session_source_authority.sql`)
  and ledger `count_requires_session`; invent added portable pgTAP privilege
  proofs in the same test. Resolution keeps both tip source-authority asserts
  and invent pgTAP plan/helper asserts.
- Soft additive with tip cupful-alias / MISE-005D stack; no migration remap
  (this cut has no SQL migration)
- Does not re-cut tip stack through #1933 / #1932 / #1931 / #1930 / #1929
- **Supersedes #1456 / #1430 / #1183** — close them when this merges; do not also
  merge those

## Fix

- Replace both `function_privs_are` calls with portable
  `has_function_privilege` proofs for `service_role` EXECUTE (true) and
  `authenticated` EXECUTE (false)
- Keep `plan(8)` derived from eight source assertion call sites
  (`has_table`×2, `policies_are`×2, `is`×4)
- Harden `withTimeout` with a one-shot `settled` guard; keep `unref`
- Hold a short ref'd keep-alive in hung-cycle and late-settlement proofs, then
  settle the hung work so siblings are not cancelled
- Extend the inventory count-session static security test so it refuses
  `function_privs_are` and requires `plan(N)` to match counted call sites

## Verification

- pgTAP assertion call sites from source (`has_table|policies_are|is`): **8**
  (matches `plan(8)`)
- Soft contested security count-session static asserts retained + invent pgTAP
  plan pin
- Focused `recalculationCycles` **12/12** (includes late-settlement proof; 0 cancelled)
- Focused security count-session service-owned path **1/1**
- `npm test` **1832** / **1832** pass / 0 fail / 0 cancelled (tip #1933 was 1831; +1 late-settlement)
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test` this hour; portable privilege
  proofs + static plan pin committed

## Suggested merge order

… → **#1933** → this PR (close #1456/#1430/#1183 when it merges; do not also
merge those; this already includes #1933…#1690).

Next alone-OK invent after scout: remaining open alone-OK evidence tips in
#1457–#1522 / pilot-readiness #1457–#1466 / dependency audit #1459; avoid
contested receive #670/#1108–#1109 and leave alone approval pairing
#1365/#1366; do not re-cut tip stack through this PR / #1933 or tip-already-present
evidence; do not re-cut already-ready **#1349**.
