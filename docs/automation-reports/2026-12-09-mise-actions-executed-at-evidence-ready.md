# Ready cut: mise_actions executed_at INSERT evidence

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-actions-executed-at-evidence-ready`  
Ready re-cut of draft **#1304**

## Gap

`mise_actions.executed_at` is nullable because non-executed statuses and
failure UPDATEs legitimately leave it null. Hosted writers that advance an
action to `executed` stamp `executed_at`, and the foundation backfill stamps
it when inserting already-sent supplier orders as `executed`, but direct /
`service_role` inserts can still mint an `executed` action with
`executed_at = null` — a completed-action claim Activity / audit analysis
cannot place in time. Client DML is already revoked; service_role / direct
INSERT paths still reach the table. Pre-execution inserts
(`waiting_for_approval` / `prepared` / `failed`) legitimately leave
`executed_at` null.

## Change

- Domain helper `validateMiseActionsExecutedAtEvidence`
  (`missing_executed_at`)
- Additive migration renamed on soft-seq tip to
  `20261210660000_mise_actions_executed_at_evidence.sql`
  (original alone-OK path was `20261209020000`)
- BEFORE INSERT tip only — intentionally **no** NOT NULL / CHECK restore
  (preserves non-executed rows and failure UPDATEs that leave `executed_at`
  null)
- Does not rewrite `decide_mise_action` or supplier-send writers
- Does not require `executed_at` for pre-execution or failed statuses
- pgTAP plan=7 from assertion call sites

## Alone-OK

Ready re-cut of draft **#1304** onto `origin/main` @ `78da7376`. Orthogonal to
tip stacks #1263–#1322 / ready cuts through #1645, mise_actions decision-actor
tip (#1298 / #1644), locale / ASCII-C pins, inventory / purchase-line /
count-session / supplier-delivery / activity actor tips, and later
mise_actions failure/rollback tips (#1305/#1306). Soft-seq preferred after
#1644 when stacking on the shared `mise_actions` BEFORE INSERT tip surface;
alone-OK versus other tip stacks.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=7 from assertion call sites)
- `npm test` — 687 tests / 680 pass / 0 fail / 7 cancelled (pre-existing
  withTimeout cancelledByParent; unchanged vs draft #1304)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1304**.

Deploy the additive migration before hosted use.
