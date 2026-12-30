# Soft-seq ready: Square OAuth failure_code evidence

Date: 2026-12-22 03:00Z  
Baseline tip: **#1802** `cursor/mise-pos-catalog-mapping-verified-time-actor-evidence-soft-seq-ready` @ `ffd21ee5`  
Branch: `cursor/mise-square-oauth-failure-evidence-soft-seq-ready`  
Alone-OK / main tip superseded: **#1654** (`cursor/mise-square-oauth-failure-evidence-ready`) / draft **#1324**

## Gap

`private.square_oauth_flows.failure_code` is nullable so open flows (no
`failed_at`) and successful completions (`completed_at`) can omit failure text.
Soft table constraints only forbid completed and failed together; they do not
require `failure_code` when `failed_at` is set. Hosted
`service_fail_square_oauth` stamps a bounded slug on UPDATE, but direct /
SECURITY DEFINER inserts can still mint unexplained terminal OAuth failures.
Client and service_role DML are already revoked; begin writers INSERT open
flows with `failed_at` null, then stamp evidence on the fail UPDATE.

## Soft-seq recon

Cherry-picked `240d77a6` onto tip `#1802` with clean auto-merge. Migration
renamed forward from `20261209100000` →
`20261210480000_square_oauth_failure_evidence.sql`
so it sorts after tip
`20261210470000_pos_catalog_mapping_verified_time_actor_evidence.sql`.

Soft contested fixtures:

- Tip `#1796` Square claimed_at requires `claimed_at` whenever `completed_at`
  is set on INSERT. This tip's completed accept fixture now stamps
  `claimed_at` for tip coexistence (same pattern as tip `#1798`).
- Tip `#1798` Square failed_at already stamps `failed_at` together with
  `failure_code` on failed-flow accept fixtures — no tip coexistence stamp
  required for this tip's failed accepts.
- Soft contested dual leave-alones with tip `#1798` / alone-OK `#1659`: neither
  tip's pgTAP currently leaves alone the companion soft-null
  (failure_code-without-failed_at / failed_at-without-failure_code) as an
  accept, so no dual leave-alone fixture flip was required. Begin writers
  INSERT open flows without either field.
- Tip POS catalog verified stack through `#1802` does not touch
  `square_oauth_flows` — no fixture diff there.

## Changes

- Domain helper `validateSquareOauthFailureEvidence` (`missing_failure_code`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  failed_at-implies-code CHECK — leaves open / completed rows and failure
  UPDATEs alone)
- Exception message: `Square OAuth failure evidence is required`
- pgTAP plan=9 from assertion call sites
- TS static test migration path updated to the renamed soft-seq timestamp
- Completed fixture stamps `claimed_at` for tip `#1796` coexistence

## Verification

- `npm run typecheck` — passed
- Focused: failure + failed_at + claimed_at suites — **12/12**
  (`tests/squareOauthFailureEvidence.test.ts` 4/4)
- Assertion call sites from source (TS `assert.*`): **32**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1196 total / 1189 pass / 0 fail / 7 cancelled
  (inherited `recalculationCycles.test.ts` timeout-harness cancellations;
  unrelated to this tip; same pattern as prior soft-seq tips)
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK / main tip **#1654** (and draft **#1324**)

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1802** → **this PR**.

## Out of scope

- Gmail OAuth failure_code (#1655) — next soft-seq candidate after this
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- tip stack through #1802 / #1798 / #1797 / #1796 / #1690–#1695 (already on tip)
