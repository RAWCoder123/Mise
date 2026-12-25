# Soft-seq ready: Square OAuth claimed_at evidence

Date: 2026-12-21 19:00Z  
Baseline tip: **#1795** `cursor/mise-gmail-oauth-claimed-at-evidence-soft-seq-ready` @ `7c0b16d5`  
Branch: `cursor/mise-square-oauth-claimed-at-evidence-soft-seq-ready`  
Alone-OK / main tip superseded: **#1657** (`cursor/mise-square-oauth-claimed-at-evidence-ready`) / draft **#1331**

## Gap

`private.square_oauth_flows.claimed_at` is nullable because open flows and
pre-claim failures legitimately leave it null. Soft table constraints only
forbid `completed_at` and `failed_at` together; they do not require
`claimed_at` when `completed_at` is set. Hosted `service_complete_square_oauth`
requires an already-claimed flow before stamping `completed_at` on UPDATE.
Hosted `service_fail_square_oauth` may fail an unclaimed flow and must remain
allowed. Direct / SECURITY DEFINER INSERT paths can still mint a row with
`completed_at` set and `claimed_at` null — a "completed" OAuth flow that was
never claimed. Client and service_role DML are already revoked; begin writers
INSERT open flows with both timestamps null, then stamp claim and completion
on later UPDATEs.

## Soft-seq recon

Cherry-picked `03d923fe` onto tip `#1795` with clean auto-merge.
Migration renamed forward from `20261209130000` →
`20261210410000_square_oauth_claimed_at_evidence.sql`
so it sorts after tip
`20261210400000_gmail_oauth_claimed_at_evidence.sql`.

Soft contested fixtures:

- None required against tip `#1795`. Tip stacks through `#1795` do not touch
  `private.square_oauth_flows` evidence stamps.
- Soft contested merge with `#1654`'s completed_at-without-failure fixture
  remains deferred until that tip lands (must stamp `claimed_at` when both
  land). Begin writers INSERT open flows without `claimed_at` /
  `completed_at` — no tip-coexistence fixture stamps required on `#1795`.

## Changes

- Domain helper `validateSquareOauthClaimedAtEvidence` (`missing_claimed_at`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  completed-implies-claimed CHECK — leaves open / failed rows and claim /
  complete UPDATEs alone)
- Exception message: `Square OAuth claim time evidence is required`
- pgTAP plan=9 from assertion call sites
- TS static test migration path updated to the renamed soft-seq timestamp

## Verification

- `npm run typecheck` — passed
- Focused: `tests/squareOauthClaimedAtEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **34**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1166 total / 1159 pass / 0 fail / 7 cancelled
  (inherited `recalculationCycles.test.ts` timeout-harness cancellations;
  unrelated to this tip; same pattern as prior soft-seq tips)
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK / main tip **#1657** (and draft **#1331**)

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1795** → **this PR**.

## Out of scope

- Gmail / Square OAuth failed_at (#1658 / #1659)
- Gmail / Square OAuth failure_code (#1655 / #1654) — soft contested when
  pairing with this tip (#1654 fixture must stamp claimed_at)
- POS catalog mapping verified_by (#1361)
- leave-alone approval pairing (#1365 / #1366)
- contested receive (#670 / #1108–#1109)
- campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- tip stack through #1795 / #1794 / #1690–#1695 (already on tip)
