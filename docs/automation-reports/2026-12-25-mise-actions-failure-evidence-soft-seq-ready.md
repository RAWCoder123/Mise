# Soft-seq ready cut: mise_actions failure evidence

Date: 2026-12-25  
Stacked on tip **#1819** @ `3e351208`  
Branch: `cursor/mise-actions-failure-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1647** (draft **#1305**)

## Gap

`mise_actions.error_code` and `error_message` are nullable because
non-failure statuses (`prepared`, `waiting_for_approval`, `approved`,
`executed`, …) legitimately leave them null. Hosted
`private.service_record_mise_action_failure` already rejects failure
recording without a slug `error_code` and a non-empty `error_message`
when advancing an action to `failed` or `unverified` via UPDATE, but
direct / `service_role` inserts can still mint a terminal failure claim
with both fields null — a failure Activity / audit analysis cannot
explain. Client DML is already revoked; service_role / direct INSERT
paths still reach the table.

## Change

- Domain helper `validateMiseActionsFailureEvidence`
  (`missing_error_code` / `missing_error_message`)
- Additive migration renamed
  `20261209030000` → `20261210650000_mise_actions_failure_evidence.sql`
  past tip mise_actions rollback evidence `20261210640000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-error CHECK (preserves non-failure rows)
- Does not rewrite `decide_mise_action` or
  `service_record_mise_action_failure`
- Does not require failure evidence for pre-failure or `executed`
  statuses
- Failure UPDATEs remain allowed (INSERT-only tip)
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `d4a63f33` onto tip **#1819** was clean.

- Tip fixtures INSERT `waiting_for_approval` without failure evidence —
  left alone
- No tip-stack fixture INSERTs a successful `failed` / `unverified` row
  without error evidence
- This tip's `executed` fixture already stamps `executed_at` (alone-OK
  versus #1646 executed_at tip when later stacked)
- Orthogonal to tip stacks through #1819 (mise_actions rollback,
  sales_imports failure, approved count-session submit-time / submitter,
  supplier email delivery failure, recipe confirmed-by, outreach, OAuth,
  POS catalog evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **32**; pgTAP plan **7**
- focused suite — **4/4** passed
- `npm test` — **1264** total / **1257** pass / **0** fail / **7** cancelled
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1647 / #1305** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
