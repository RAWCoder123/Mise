# Soft-seq ready: Gmail OAuth failed_at evidence

Date: 2026-12-21 20:00Z  
Baseline tip: **#1796** `cursor/mise-square-oauth-claimed-at-evidence-soft-seq-ready` @ `e92f9623`  
Branch: `cursor/mise-gmail-oauth-failed-at-evidence-soft-seq-ready`  
Alone-OK / main tip superseded: **#1658** (`cursor/mise-gmail-oauth-failed-at-evidence-ready`) / draft **#1344**

## Gap

`private.gmail_oauth_flows.failed_at` is nullable so open flows and
successful completions can omit failure time. Soft table constraints only
forbid completed and failed together; they do not require `failed_at` when
`failure_code` is set. Tip #1325 / ready #1655 closes null/blank
`failure_code` when `failed_at` is already set. Hosted
`service_fail_gmail_oauth` stamps both fields together on UPDATE, but direct
/ SECURITY DEFINER inserts can still mint a non-empty `failure_code` with
`failed_at` null — a failure reason on a flow that still looks open to the
expiry index. Client and service_role DML are already revoked; begin writers
INSERT open flows with both fields null, then stamp evidence on the fail
UPDATE.

## Soft-seq recon

Cherry-picked `abb68c26` onto tip `#1796` with clean auto-merge.
Migration renamed forward from `20261209140000` →
`20261210420000_gmail_oauth_failed_at_evidence.sql`
so it sorts after tip
`20261210410000_square_oauth_claimed_at_evidence.sql`.

Soft contested fixtures:

- Tip `#1795` / `#1796` Gmail claimed_at stack already stamps
  `failed_at` together with `failure_code` on its failed-flow accept fixture,
  so no tip coexistence stamp was required for this tip.
- This tip's completed_at accept fixture already stamps `claimed_at` for
  coexistence with tip `#1795` / alone-OK `#1656` / ready `#1795`.
- Soft contested merge with `#1655` failure_code-without-failed_at fixtures
  remains deferred until that tip lands (none today on tip; would need
  `failed_at` when both land). Begin writers INSERT open flows without
  `failure_code` / `failed_at`.

## Changes

- Domain helper `validateGmailOauthFailedAtEvidence` (`missing_failed_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  failure_code-implies-failed_at CHECK — leaves open / completed rows and
  failure UPDATEs alone)
- Exception message: `Gmail OAuth failure time is required`
- pgTAP plan=9 from assertion call sites
- TS static test migration path updated to the renamed soft-seq timestamp

## Verification

- `npm run typecheck` — passed
- Focused: `tests/gmailOauthFailedAtEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **33**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1170 total / 1163 pass / 0 fail / 7 cancelled
  (inherited `recalculationCycles.test.ts` timeout-harness cancellations;
  unrelated to this tip; same pattern as prior soft-seq tips)
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK / main tip **#1658** (and draft **#1344**)

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1796** → **this PR**.

## Out of scope

- Square OAuth failed_at (#1659 / draft #1345)
- Gmail / Square OAuth failure_code (#1655 / #1654)
- POS catalog mapping verified_by (#1361)
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- tip stack through #1796 / #1795 / #1690–#1695 (already on tip)
