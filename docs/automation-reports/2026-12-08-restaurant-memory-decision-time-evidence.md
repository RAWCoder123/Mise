# Restaurant memory decision time INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-restaurant-memory-decision-time-evidence-ready`  
Ready re-cut of draft **#1308**

## Gap

`restaurant_memories.corrected_at` is nullable because pre-decision `active`
learned-pattern inserts legitimately leave it null. Hosted
`public.update_restaurant_memory` stamps `corrected_at = now()` via UPDATE for
confirmed / corrected / dismissed / forgotten / disabled decisions.

Direct INSERTs could still mint those decision statuses with
`corrected_at = null`, leaving a manager decision that cannot be placed in
time. Account-deletion anonymization clears only `corrected_by`
(`ON DELETE SET NULL`) and preserves `corrected_at`.

## Change

- Domain: `validateRestaurantMemoryDecisionTimeEvidence` →
  `missing_corrected_at` when status is a manager decision and timestamp is
  absent.
- Additive BEFORE INSERT tip only (no NOT NULL / CHECK).
- Migration `20261208100000_restaurant_memory_decision_time_evidence.sql`
  (forward-dated past `20261208090000` decision-actor tip).
- Active inserts remain allowed without `corrected_at`.
- Does not rewrite `update_restaurant_memory`.
- pgTAP plan = 10 (derived from assertion call sites).

## Alone-OK

Orthogonal to restaurant-memory locale / ASCII-C pins, companion actor tip
#1299 / #1629, mise-action decision actor #1298, and inventory / purchase-line /
activity actor tips (#1626–#1628).

## Verification

- `npm run typecheck` — passed
- focused restaurant-memory decision-time suite — 4/4
- `npm test` — 680 passed / 0 fail / 7 cancelled (known `withTimeout` flaky suite; open #1183)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable in this environment
