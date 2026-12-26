# Ready cut: restaurant memory decision time INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-restaurant-memory-decision-time-evidence-ready`  
Ready re-cut of draft **#1308**

## Gap

`restaurant_memories.corrected_at` stays nullable so pre-decision `active`
learned-pattern inserts can leave the timestamp unset. Hosted
`public.update_restaurant_memory` stamps `corrected_at = now()` via UPDATE for
confirmed / corrected / dismissed / forgotten / disabled decisions, but direct
inserts can mint those decision statuses with `corrected_at` null. Activity /
audit analysis then cannot place the manager decision in time. Account deletion
clears only `corrected_by` while preserving `corrected_at`.

## Change

- Domain helper `validateRestaurantMemoryDecisionTimeEvidence`
  (`missing_corrected_at`)
- Additive migration
  `20261208100000_restaurant_memory_decision_time_evidence.sql`
  (forward-dated past `20261208090000` decision-actor tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL / status-implies-timestamp
  CHECK (tip stays INSERT-only; orthogonal to companion corrected_by tip)
- Does not rewrite `update_restaurant_memory`
- Does not require `corrected_at` when status is still `active`
- pgTAP plan=10 from assertion call sites

## Alone-OK

Ready re-cut of draft **#1308** onto `origin/main` @ `78da7376`. Companion to
decision-actor tip #1299 / ready **#1629**. Orthogonal to restaurant-memory
locale / ASCII-C pins, mise-action decision actor #1298, inventory count
session tips #1627/#1628, activity user-actor #1626, and purchase-line actor
tips. Soft-sequential preferred if another `restaurant_memories` BEFORE INSERT
tip merges first.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=10 from assertion call sites)
- `npm test` — 680 pass / 0 fail / 7 cancelled (inherited withTimeout parent cancellations)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1308**.

Deploy the additive migration before hosted use.
