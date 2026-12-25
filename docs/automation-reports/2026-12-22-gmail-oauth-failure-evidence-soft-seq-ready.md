# Soft-seq ready: Gmail OAuth failure_code evidence

Date: 2026-12-22 04:00Z  
Baseline tip: **#1803** `cursor/mise-square-oauth-failure-evidence-soft-seq-ready` @ `20810c3b`  
Branch: `cursor/mise-gmail-oauth-failure-evidence-soft-seq-ready`  
Alone-OK / main tip superseded: **#1655** (`cursor/mise-gmail-oauth-failure-evidence-ready`) / draft **#1325**

## Gap

`private.gmail_oauth_flows.failure_code` is nullable so open flows (no
`failed_at`) and successful completions (`completed_at`) can omit failure text.
Soft table constraints only forbid completed and failed together; they do not
require `failure_code` when `failed_at` is set. Hosted
`service_fail_gmail_oauth` stamps a bounded slug on UPDATE, but direct /
SECURITY DEFINER inserts can still mint unexplained terminal OAuth failures.
Client and service_role DML are already revoked; begin writers INSERT open
flows with `failed_at` null, then stamp evidence on the fail UPDATE.

## Soft-seq recon

Cherry-picked `3ec2bd31` onto tip `#1803` with clean auto-merge. Migration
renamed forward from `20261209110000` →
`20261210490000_gmail_oauth_failure_evidence.sql`
so it sorts after tip
`20261210480000_square_oauth_failure_evidence.sql`.

Soft contested fixtures:

- Tip `#1795` Gmail claimed_at requires `claimed_at` whenever `completed_at`
  is set on INSERT. This tip's completed accept fixture now stamps
  `claimed_at` for tip coexistence (same pattern as tip `#1797` / Square
  soft-seq `#1803`).
- Tip `#1797` Gmail failed_at already stamps `failed_at` together with
  `failure_code` on failed-flow accept fixtures — no tip coexistence stamp
  required for this tip's failed accepts.
- Soft contested dual leave-alones with tip `#1797` / alone-OK `#1658`: neither
  tip's pgTAP currently leaves alone the companion soft-null
  (failure_code-without-failed_at / failed_at-without-failure_code) as an
  accept that this tip would flip, so no dual leave-alone fixture flip was
  required. Tip `#1797` does leave blank `failure_code` without `failed_at`
  unconstrained; this tip only fires when `failed_at` is set. Begin writers
  INSERT open flows without either field.
- Tip Square OAuth failure_code `#1803` does not touch `gmail_oauth_flows` —
  no fixture diff there.

## Changes

- Domain helper `validateGmailOauthFailureEvidence` (`missing_failure_code`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  failed_at-implies-code CHECK — leaves open / completed rows and failure
  UPDATEs alone)
- Exception message: `Gmail OAuth failure evidence is required`
- pgTAP plan=9 from assertion call sites
- TS static test migration path updated to the renamed soft-seq timestamp
- Completed fixture stamps `claimed_at` for tip `#1795` coexistence

## Verification

- `npm run typecheck` — passed
- Focused: failure + failed_at + claimed_at suites — **12/12**
  (`tests/gmailOauthFailureEvidence.test.ts` 4/4)
- Assertion call sites from source (TS `assert.*`): **32**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1200 total / 1193 pass / 0 fail / 7 cancelled
  (inherited `recalculationCycles.test.ts` timeout-harness cancellations;
  unrelated to this tip; same pattern as prior soft-seq tips)
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK / main tip **#1655** (and draft **#1325**)

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1803** → **this PR**.

## Out of scope

- Contested receive (#670 / #1108–#1109)
- Leave-alone approval pairing (#1365 / #1366)
- Campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- Tip stack through #1803 / #1802 / #1798 / #1797 / #1796 / #1690–#1695
  (already on tip)
