# Ready cut: Gmail OAuth failure evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-gmail-oauth-failure-evidence-ready`  
Ready re-cut of draft **#1325**

## Gap

`private.gmail_oauth_flows.failure_code` is nullable so open flows (no
`failed_at`) and successful completions (`completed_at`) can omit failure text.
Soft table constraints only forbid completed and failed together; they do not
require `failure_code` when `failed_at` is set. Hosted
`service_fail_gmail_oauth` stamps a bounded slug on UPDATE, but direct /
SECURITY DEFINER inserts can still mint unexplained terminal OAuth failures.
Client and service_role DML are already revoked.

## Change

- Domain helper `validateGmailOauthFailureEvidence`
  (`missing_failure_code`)
- Additive migration
  `20261209110000_gmail_oauth_failure_evidence.sql`
  (forward-dated past `20261209100000` Square OAuth failure tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  failed_at-implies-code CHECK
- Does not rewrite Gmail OAuth begin / fail / complete writers
- Open / completed inserts and failure UPDATEs remain allowed
- pgTAP plan=9 from assertion call sites

## Alone-OK / soft-seq

Ready re-cut of draft **#1325** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks through #1654 / ready cuts of mise_actions failure
evidence (#1305 / #1647), sales_imports failure (#1322 / #1649),
supplier-email delivery failure (#1323 / #1652), and Square OAuth failure
evidence (#1324 / #1654). Begin writers INSERT open flows without `failed_at`
— no soft-seq fixture stamps required. No fixture on main INSERTs a failed
Gmail OAuth flow without `failure_code`.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=9 from assertion call sites)
- `npm test` — 687 tests / 680 pass / 0 fail / 7 cancelled (withTimeout baseline)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1325**.

Deploy the additive migration before hosted use.
