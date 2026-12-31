# Ready cut: inventory count-session workflow actor INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-count-session-workflow-actor-evidence-ready`  
Ready re-cut of draft **#1296**

## Gap

`inventory_count_sessions.submitted_by` / `approved_by` / `cancelled_by` stay
nullable so account deletion can anonymize only the operator while preserving
the session's operational history. Soft CHECKs already require the matching
`*_at` timestamp when status is submitted / approved / cancelled, but they do
not require the matching actor. Hosted submit / approve / cancel RPCs stamp
`p_actor_user_id` via UPDATE, but direct inserts can mint terminal-status count
sessions with a matching timestamp and a null workflow actor. Activity / audit
analysis then cannot pin the workflow step to an operator.

## Change

- Domain helper `validateInventoryCountSessionWorkflowActorEvidence`
  (`missing_submitted_by` / `missing_approved_by` / `missing_cancelled_by`)
- Additive migration
  `20261208080000_inventory_count_session_workflow_actor_evidence.sql`
  (forward-dated past `20261208070000` started_by tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL / status-implies-actor
  CHECK (would block account-deletion anonymization UPDATEs)
- Does not rewrite begin/submit/approve/cancel writers
- Does not require workflow actors when status is `in_progress`
- pgTAP plan=11 from assertion call sites

## Alone-OK

Ready re-cut of draft **#1296** onto `origin/main` @ `78da7376`. Orthogonal to
starter attribution #1295/#1627, approved-submit tips #1320/#1321, workflow dual
tips #1368/#1372/#1532/#1533, inventory provenance #1618/#1619, and activity
user-actor #1626/#1301. Soft-sequential preferred if another
`inventory_count_sessions` BEFORE INSERT tip merges first. Contested with #1627
after both land (#1627 attributed cancelled fixture then needs `cancelled_by`).
Soft-seq stamp (2026-12-09): attributed approved accept fixture now also
stamps `submitted_by` / `submitted_at` so stacking #1320/#1321 does not
regress this suite.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=11 from assertion call sites)
- `npm test` — 680 pass / 0 fail / 7 cancelled (inherited withTimeout parent cancellations)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1296**.

Deploy the additive migration before hosted use.
