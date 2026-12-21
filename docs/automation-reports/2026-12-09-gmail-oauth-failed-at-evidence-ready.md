# Ready cut: Gmail OAuth failed_at evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-gmail-oauth-failed-at-evidence-ready`  
Ready re-cut of draft **#1344**

## Gap

`private.gmail_oauth_flows.failed_at` is nullable so open flows and
successful completions can omit failure time. Soft table constraints only
forbid completed and failed together; they do not require `failed_at` when
`failure_code` is set. Tip #1325 / ready #1655 closes null/blank
`failure_code` when `failed_at` is already set. Hosted
`service_fail_gmail_oauth` stamps both fields together on UPDATE, but direct
/ SECURITY DEFINER inserts can still mint a non-empty `failure_code` with
`failed_at` null — a failure reason on a flow that still looks open to the
expiry index. Client and service_role DML are already revoked.

## Change

- Domain helper `validateGmailOauthFailedAtEvidence`
  (`missing_failed_at`)
- Additive migration
  `20261210420000_gmail_oauth_failed_at_evidence.sql`
  (soft-seq forward-dated past tip `20261210410000` Square OAuth claimed_at)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  failure_code-implies-failed_at CHECK
- Does not rewrite Gmail OAuth begin / fail / complete writers
- Open / completed inserts without `failure_code` and failure UPDATEs remain
  allowed
- pgTAP plan=9 from assertion call sites
- Soft-seq: completed fixture stamps `claimed_at` for coexistence with
  #1656

## Alone-OK / soft-seq

Ready re-cut of draft **#1344** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks through #1657 / ready cuts of Gmail OAuth failure
evidence (#1325 / #1655), Gmail OAuth claim-time evidence (#1330 / #1656),
and Square OAuth claim-time evidence (#1331 / #1657). Begin writers INSERT
open flows without `failure_code` / `failed_at` — no soft-seq fixture stamps
required on main for #1655. Soft contested merge: #1655 fixtures that mint a
non-empty `failure_code` without `failed_at` (none today) would need the
timestamp once this lands. Soft contested merge with #1656 is pre-stamped:
this tip's completed_at fixture includes `claimed_at`. Sibling Square tip
invents separately (draft **#1345**).

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=9 from assertion call sites)
- `npm test` — 687 tests / 680 pass / 0 fail / 7 cancelled (withTimeout baseline)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1344** (and leave sibling draft **#1345** for its own ready
cut).

Deploy the additive migration before hosted use.
