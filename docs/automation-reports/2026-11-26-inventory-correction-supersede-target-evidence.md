# Inventory correction supersede-target evidence

Date: 2026-12-05  
Branch: `cursor/mise-inventory-correction-supersede-target-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1291

## Gap

Hosted `public.record_inventory_event` already requires `supersedes_event_id`
(when present) to resolve under the same `restaurant_id` and
`inventory_item_id`. Soft CHECKs on `origin/main` only require
`event_type = 'correction'` when a supersedes id is present, and the FK is a
bare `references inventory_events(id)`.

Direct inserts can therefore stamp a correction onto:

- a different inventory item inside the same restaurant; or
- an event that belongs to another restaurant.

Projection then applies the forged correction delta under the wrong item while
Activity / waste-repair analysis treat the foreign id as durable repair
evidence.

## Change

- Domain helper `validateInventoryCorrectionSupersedeTargetEvidence`
  (`supersede_target_*` codes).
- Additive BEFORE INSERT tip only (no CHECK — cross-row identity).
- pgTAP plan=10 from assertion call sites.

## Alone-OK

Orthogonal to orphan-supersede #394, exact-reverse #395, correction
note/reason/source tips (#1272–#1274 / #1542/#1548/#1555), inventory
source/actor/transfer tips, purchase-line supersede identity #1290, and
product correction UIs #345/#350. Does not rewrite `record_inventory_event`.

## Verification

- `npm run typecheck` — passed
- focused supersede-target suite — passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan=10 committed from assertion call sites
