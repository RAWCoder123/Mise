# Soft-seq ready: Gmail OAuth claimed_at evidence

Date: 2026-12-21 18:00Z  
Baseline tip: **#1794** `cursor/mise-outreach-enrollment-claimed-at-source-evidence-soft-seq-ready` @ `c936da8b`  
Branch: `cursor/mise-gmail-oauth-claimed-at-evidence-soft-seq-ready`  
Alone-OK / main tip superseded: **#1656** (`cursor/mise-gmail-oauth-claimed-at-evidence-ready`) / draft **#1330**

## Gap

`private.gmail_oauth_flows.claimed_at` is nullable because open flows and
pre-claim failures legitimately leave it null. Soft table constraints only
forbid `completed_at` and `failed_at` together; they do not require
`claimed_at` when `completed_at` is set. Hosted `service_complete_gmail_oauth`
requires an already-claimed flow before stamping `completed_at` on UPDATE.
Hosted `service_fail_gmail_oauth` may fail an unclaimed flow and must remain
allowed. Direct / SECURITY DEFINER INSERT paths can still mint a row with
`completed_at` set and `claimed_at` null — a "completed" OAuth flow that was
never claimed. Client and service_role DML are already revoked; begin writers
INSERT open flows with both timestamps null, then stamp claim and completion
on later UPDATEs.

## Soft-seq recon

Cherry-picked `7de0858990c0` onto tip `#1794` with clean auto-merge.
Migration renamed forward from `20261209120000` →
`20261210400000_gmail_oauth_claimed_at_evidence.sql`
so it sorts after tip
`20261210390000_outreach_enrollment_claimed_at_source_evidence.sql`.

Soft contested fixtures:

- None required against tip `#1794`. Tip stacks through `#1794` do not touch
  `private.gmail_oauth_flows` evidence stamps.
- Soft contested merge with `#1655`'s completed_at-without-failure fixture
  remains deferred until that tip lands (must stamp `claimed_at` when both
  land). Begin writers INSERT open flows without `claimed_at` /
  `completed_at` — no tip-coexistence fixture stamps required on `#1794`.

## Changes

- Domain helper `validateGmailOauthClaimedAtEvidence` (`missing_claimed_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  completed-implies-claimed CHECK — leaves open / failed rows and claim /
  complete UPDATEs alone)
- Exception message: `Gmail OAuth claim time evidence is required`
- pgTAP plan=9 from assertion call sites
- TS static test migration path updated to the renamed soft-seq timestamp

## Verification

- `npm run typecheck` — passed
- Focused: `tests/gmailOauthClaimedAtEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **34**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1162 total / 1162 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK / main tip **#1656** (and draft **#1330**)

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1794** → **this PR**.

## Out of scope

- Square OAuth claimed_at (#1657 / draft #1331) — next soft-seq candidate
- Gmail / Square OAuth failed_at (#1658 / #1659)
- Gmail / Square OAuth failure_code (#1655 / #1654) — soft contested when
  pairing with this tip
- POS catalog mapping verified_by (#1361)
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- tip stack through #1794 / #1793 / #1690–#1695 (already on tip)
