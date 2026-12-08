# Ready cut: inventory count-session started_by INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-count-session-started-by-evidence-ready`  
Ready re-cut of draft **#1295**

## Gap

`inventory_count_sessions.started_by` is nullable so account deletion can
anonymize only the starter while preserving the session's operational history.
Hosted `private.service_begin_inventory_count_session` stamps
`p_actor_user_id`, but direct inserts can mint unattributable physical-count
sessions. Activity / audit analysis then cannot pin the session to an operator.

## Change

- Domain helper `validateInventoryCountSessionStartedByEvidence`
  (`missing_started_by`)
- Additive migration
  `20261208070000_inventory_count_session_started_by_evidence.sql`
  (forward-dated past `20261208060000` activity user-actor tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL CHECK (would block
  account-deletion anonymization UPDATEs)
- Does not rewrite begin/submit/approve/cancel writers
- Does not require `submitted_by` / `approved_by` / `cancelled_by` at INSERT
- pgTAP plan=8 from assertion call sites

## Alone-OK

Ready re-cut of draft **#1295** onto `origin/main` @ `78da7376`. Orthogonal to
terminal workflow-actor tip #1296, approved-submit tips #1320/#1321, workflow
dual tips #1368/#1372, inventory provenance #1618/#1619, and activity user-actor
#1626/#1301. Soft-sequential preferred if another `inventory_count_sessions`
BEFORE INSERT tip merges first. Contested only after #1296 lands (cancelled
fixtures then need `cancelled_by`).

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=8 from assertion call sites)
- `npm test` — 680 pass / 0 fail / 7 cancelled (inherited withTimeout parent cancellations)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1295**.

Deploy the additive migration before hosted use.
