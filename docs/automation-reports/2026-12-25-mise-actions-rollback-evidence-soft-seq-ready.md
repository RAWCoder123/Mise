# Soft-seq ready cut: mise_actions rollback evidence

Date: 2026-12-25  
Stacked on tip **#1818** @ `674930d0`  
Branch: `cursor/mise-actions-rollback-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1648** (draft **#1306**)

## Gap

`mise_actions.rollback_reference` is nullable because non-reversed statuses
(`prepared`, `waiting_for_approval`, `approved`, `executed`, `failed`, …)
legitimately leave it null. Domain `markReversed` already takes a rollback
reference argument (trimmed) when advancing an action to `reversed` via
UPDATE, but direct / `service_role` inserts can still mint a terminal
reversal claim with `rollback_reference` null — a reversal Activity / audit
analysis cannot explain. Client DML is already revoked; service_role /
direct INSERT paths still reach the table.

## Change

- Domain helper `validateMiseActionsRollbackEvidence`
  (`missing_rollback_reference`)
- Additive migration renamed
  `20261209040000` → `20261210640000_mise_actions_rollback_evidence.sql`
  past tip sales_imports failure evidence `20261210630000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-reference CHECK (preserves non-reversed rows)
- Does not rewrite `decide_mise_action` or
  `service_record_mise_action_failure`
- Does not require rollback evidence for pre-reversal or `executed`
  statuses
- Reversal UPDATEs remain allowed (INSERT-only tip)
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `c14226fa` onto tip **#1818** was clean.

- Tip fixtures INSERT `waiting_for_approval` without `rollback_reference` —
  left alone
- No tip-stack fixture INSERTs a successful `reversed` row without rollback
  evidence
- This tip's `executed` fixtures already stamp `executed_at` (alone-OK versus
  #1646 executed_at tip when later stacked)
- Orthogonal to tip stacks through #1818 (sales_imports failure, approved
  count-session submit-time / submitter, supplier email delivery failure,
  recipe confirmed-by, outreach, OAuth, POS catalog evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **29**; pgTAP plan **7**
- focused suite — **4/4** passed
- `npm test` — **1260** total / **1253** pass / **0** fail / **7** cancelled
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1648 / #1306** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
