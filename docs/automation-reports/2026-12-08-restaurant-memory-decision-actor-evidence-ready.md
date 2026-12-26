# Ready cut: restaurant memory decision actor INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-restaurant-memory-decision-actor-evidence-ready`  
Ready re-cut of draft **#1299**

## Gap

`restaurant_memories.corrected_by` stays nullable so account deletion can
anonymize only the operator while preserving the memory's operational history.
Hosted `public.update_restaurant_memory` stamps `auth.uid()` via UPDATE for
confirmed / corrected / dismissed / forgotten / disabled decisions, but direct
inserts can mint those decision statuses with `corrected_by` null. Activity /
audit analysis then cannot pin the manager decision to an operator.

## Change

- Domain helper `validateRestaurantMemoryDecisionActorEvidence`
  (`missing_corrected_by`)
- Additive migration
  `20261208090000_restaurant_memory_decision_actor_evidence.sql`
  (forward-dated past `20261208080000` count-session workflow-actor tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL / status-implies-actor
  CHECK (would block account-deletion anonymization UPDATEs)
- Does not rewrite `update_restaurant_memory`
- Does not require `corrected_by` when status is still `active`
- pgTAP plan=11 from assertion call sites

## Alone-OK

Ready re-cut of draft **#1299** onto `origin/main` @ `78da7376`. Orthogonal to
companion time tip #1308, mise-action decision actor #1298, inventory count
session tips #1627/#1628, activity user-actor #1626, and purchase-line actor
tips. Soft-sequential preferred if another `restaurant_memories` BEFORE INSERT
tip merges first.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=11 from assertion call sites)
- `npm test` — 680 pass / 0 fail / 7 cancelled (inherited withTimeout parent cancellations)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1299**.

Deploy the additive migration before hosted use.
