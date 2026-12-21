# Ready cut: Square OAuth failed_at evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-square-oauth-failed-at-evidence-ready`  
Ready re-cut of draft **#1345**

## Gap

`private.square_oauth_flows.failed_at` is nullable so open flows and
successful completions can omit failure time. Soft table constraints only
forbid completed and failed together; they do not require `failed_at` when
`failure_code` is set. Tip #1324 / ready #1654 closes null/blank
`failure_code` when `failed_at` is already set. Hosted
`service_fail_square_oauth` stamps both fields together on UPDATE, but direct
/ SECURITY DEFINER inserts can still mint a non-empty `failure_code` with
`failed_at` null — a failure reason on a flow that still looks open to the
expiry index. Client and service_role DML are already revoked.

## Change

- Domain helper `validateSquareOauthFailedAtEvidence`
  (`missing_failed_at`)
- Additive migration
  `20261210430000_square_oauth_failed_at_evidence.sql`
  (soft-seq renamed past tip `20261210420000` Gmail OAuth failed_at)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  failure_code-implies-failed_at CHECK
- Does not rewrite Square OAuth begin / fail / complete writers
- Open / completed inserts without `failure_code` and failure UPDATEs remain
  allowed
- pgTAP plan=9 from assertion call sites
- Soft-seq: completed fixture stamps `claimed_at` for coexistence with
  #1657

## Alone-OK / soft-seq

Ready re-cut of draft **#1345** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks through #1658 / ready cuts of Square OAuth failure
evidence (#1324 / #1654), Square OAuth claim-time evidence (#1331 / #1657),
and Gmail OAuth failed_at evidence (#1344 / #1658). Begin writers INSERT
open flows without `failure_code` / `failed_at` — no soft-seq fixture stamps
required on main for #1654. Soft contested merge: #1654 fixtures that mint a
non-empty `failure_code` without `failed_at` (none today) would need the
timestamp once this lands. Soft contested merge with #1657 is pre-stamped:
this tip's completed_at fixture includes `claimed_at`. Sibling of Gmail tip
ready **#1658**.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=9 from assertion call sites)
- `npm test` — 687 tests / 680 pass / 0 fail / 7 cancelled (withTimeout baseline)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1345**.

Deploy the additive migration before hosted use.
