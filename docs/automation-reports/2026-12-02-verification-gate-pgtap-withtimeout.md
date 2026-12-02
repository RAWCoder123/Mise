# Verification gate: count-session pgTAP privileges + withTimeout settle

Date: 2026-12-02  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-inventory-count-sessions-pgtap-privilege-main`

## Why

Two inherited verification defects kept the local security/test gates dishonest:

1. `supabase/tests/database/inventory_count_sessions.test.sql` called
   `function_privs_are(...)`, which is unavailable on the supported local pgTAP
   build. The file planned 8 assertions but aborted after the portable ones,
   leaving `npm run supabase:test` red for an environmental helper mismatch
   rather than an authorization defect. STATE.md recorded this as an inherited
   baseline failure through MISE-004A.

2. Production `withTimeout` unrefs its timer so hung recalculation cycles cannot
   pin a worker. Under `node:test`, that unref drained the event loop before the
   10ms hung-cycle proof fired, cancelling seven sibling recalculation proofs
   (`cancelledByParent`). Draft tip #1183 already described the settle fix; this
   lands it onto current main without inventing a new product tip.

## Change

- Replace both `function_privs_are` calls with portable
  `has_function_privilege` proofs for `service_role` EXECUTE (true) and
  `authenticated` EXECUTE (false), matching other database suites.
- Keep `plan(8)` derived from eight source assertion call sites
  (`has_table`×2, `policies_are`×2, `is`×4).
- Harden `withTimeout` with a one-shot `settled` guard; keep `unref`.
- Hold a short ref'd keep-alive in hung-cycle and late-settlement proofs, then
  settle the hung work so siblings are not cancelled.
- Extend the inventory count-session static security test so it refuses
  `function_privs_are` and requires `plan(N)` to match counted call sites.

## Alone-OK

- Does not re-open recipe unlink (#671), receive discrepancy (#670), pilot
  readiness (#711/#712), POS planning stale (#1246), cancel tasks (#378),
  storage/transfer (#1100), or MISE-004B (#1249).
- Lands the withTimeout settle described by draft #1183 onto current main.
- Does not invent another padded-identity tip; dependency audit remains #1429.

## Verification

- Focused `tests/recalculationCycles.test.ts`
- Focused inventory count-session assertions inside `tests/security.test.ts`
- `npm run typecheck`
- `npm test`
- `npm run security:static` / `security:backend`

Docker is unavailable in this environment, so `npm run supabase:test` is not
re-run here; the static plan/helper assertions guard the SQL contract until a
Docker-backed run can confirm pgTAP green.
