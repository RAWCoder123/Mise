# Ready cut: mise_actions failure evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-actions-failure-evidence-ready`  
Ready re-cut of draft **#1305**

## Gap

`mise_actions.error_code` and `error_message` are nullable because
non-failure statuses legitimately leave them null. Hosted
`private.service_record_mise_action_failure` already rejects failure
recording without a slug `error_code` and a non-empty `error_message`
when advancing an action to `failed` or `unverified` via UPDATE, but
direct / `service_role` inserts can still mint a terminal failure claim
with both fields null — a failure Activity / audit analysis cannot
explain. Client DML is already revoked; service_role / direct INSERT
paths still reach the table. Pre-failure inserts
(`waiting_for_approval` / `prepared` / `executed`) legitimately leave
the error fields null.

## Change

- Domain helper `validateMiseActionsFailureEvidence`
  (`missing_error_code` / `missing_error_message`)
- Additive migration renamed
  `20261209030000` → `20261210650000_mise_actions_failure_evidence.sql`
  past tip mise_actions rollback evidence `20261210640000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL / CHECK restore
  (preserves non-failure rows)
- Does not rewrite `decide_mise_action` or
  `service_record_mise_action_failure`
- Does not require failure evidence for pre-failure or `executed`
  statuses
- pgTAP plan=7 from assertion call sites

## Alone-OK

Ready re-cut of draft **#1305** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks #1263–#1322 / ready cuts through #1646,
mise_actions executed_at tip (#1304 / #1646), decision-actor tip
(#1298 / #1644), locale / ASCII-C pins, inventory / purchase-line /
count-session / supplier-delivery / activity actor tips, and later
mise_actions rollback tip (#1306). Soft-seq preferred after #1646 when
stacking on the shared `mise_actions` BEFORE INSERT tip surface — stamp
error evidence on #1646's `failed`-without-errors fixture; alone-OK
versus other tip stacks. This tip's `executed` fixture already stamps
`executed_at`, so it does not regress the #1646 tip when stacked.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=7 from assertion call sites)
- `npm test` — 687 tests / 680 pass / 0 fail / 7 cancelled (pre-existing
  withTimeout cancelledByParent; unchanged vs draft #1305)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1305**.

Deploy the additive migration before hosted use.
