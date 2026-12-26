# Ready cut: mise_actions rollback evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-actions-rollback-evidence-ready`  
Ready re-cut of draft **#1306**

## Gap

`mise_actions.rollback_reference` is nullable because non-reversed statuses
legitimately leave it null. Domain `markReversed` already takes a rollback
reference argument (trimmed) when advancing an action to `reversed` via
UPDATE, but direct / `service_role` inserts can still mint a terminal
reversal claim with `rollback_reference` null — a reversal Activity / audit
analysis cannot explain. Client DML is already revoked; service_role /
direct INSERT paths still reach the table. Pre-reversal inserts
(`waiting_for_approval` / `prepared` / `executed` / `failed`) legitimately
leave the field null.

## Change

- Domain helper `validateMiseActionsRollbackEvidence`
  (`missing_rollback_reference`)
- Additive migration
  `20261210640000_mise_actions_rollback_evidence.sql`
  (soft-seq rename past tip sales_imports failure evidence
  `20261210630000`; originally `20261209040000`)
- BEFORE INSERT tip only — intentionally **no** NOT NULL / CHECK restore
  (preserves non-reversed rows)
- Does not rewrite `decide_mise_action` or
  `service_record_mise_action_failure`
- Does not require rollback evidence for pre-reversal or `executed`
  statuses
- pgTAP plan=7 from assertion call sites

## Alone-OK

Ready re-cut of draft **#1306** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks #1263–#1322 / ready cuts through #1647,
mise_actions failure-evidence tip (#1305 / #1647), executed_at tip
(#1304 / #1646), decision-actor tip (#1298 / #1644), locale / ASCII-C pins,
inventory / purchase-line / count-session / supplier-delivery / activity
actor tips, and sales_imports failure tip (#1322). Soft-seq preferred after
#1647 when stacking on the shared `mise_actions` BEFORE INSERT tip surface;
alone-OK versus other tip stacks. This tip's `executed` fixture already
stamps `executed_at`, so it does not regress the #1646 tip when stacked.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=7 from assertion call sites)
- `npm test` — 687 tests / 687 pass / 0 fail / 0 cancelled
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1306**.

Deploy the additive migration before hosted use.
