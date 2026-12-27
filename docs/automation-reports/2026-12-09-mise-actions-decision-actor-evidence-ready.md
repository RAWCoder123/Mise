# Ready cut: mise_actions decision actor INSERT evidence

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-actions-decision-actor-evidence-ready`  
Ready re-cut of draft **#1298**

## Gap

`mise_actions.approved_by` is nullable so account-deletion anonymization can
clear only the deleted operator's auth identity (`ON DELETE SET NULL`). Hosted
`public.decide_mise_action` stamps `auth.uid()` into `approved_by` via UPDATE
for approve and reject decisions, but direct / `service_role` inserts can still
mint unattributable `approved` / `rejected` actions with `approved_by = null`.
Client DML is already revoked; service_role / direct INSERT paths still reach
the table. Pre-decision inserts (`prepared` / `waiting_for_approval`)
legitimately leave `approved_by` null.

## Change

- Domain helper `validateMiseActionsDecisionActorEvidence`
  (`missing_approved_by`)
- Additive migration
  `20261209000000_mise_actions_decision_actor_evidence.sql`
  (forward-dated past `20261208230000` supplier-delivery verified_by tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL / CHECK restore
  (preserves account-deletion anonymization UPDATEs)
- Does not rewrite `decide_mise_action`
- Does not require `approved_by` for pre-decision statuses
- pgTAP plan=11 from assertion call sites

## Alone-OK

Ready re-cut of draft **#1298** onto `origin/main` @ `78da7376`. Orthogonal to
tip stacks #1263–#1322 / ready cuts through #1643, mise_actions locale pins,
inventory / purchase-line / count-session / supplier-delivery actor tips, and
later mise_actions executed/failure/rollback tips (#1304–#1306). Soft-seq not
required for this tip.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=11 from assertion call sites)
- `npm test` — 687 / 687 pass / 0 fail / 0 cancelled
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1298**.

Deploy the additive migration before hosted use.
