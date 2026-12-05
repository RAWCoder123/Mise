# Mismatched operator_* inventory source guard

Date: 2026-12-05  
Branch: `cursor/mise-operator-source-event-match-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1264

## Gap

`public.record_inventory_event` accepted any trimmed `p_source`. Production
operator mutations stamp `operator_${event_type}`. A manager JWT could mint
`waste` with `source = operator_receipt` (or a case variant) and present the
wrong write-path provenance.

## Change

- Domain reject reason: `mismatched_operator_source`.
- Additive BEFORE INSERT trigger
  `private.reject_mismatched_operator_inventory_source`.
- Transport maps hosted `22023` message
  `Inventory operator source must match the operation`.
- pgTAP plan=8 from assertion call sites.

## Alone-OK

Orthogonal to per-type source allowlists #1263/#1265–#1269, usage/adjustment
evidence #396, and purchase-line tips.

## Verification

- `npm run typecheck` — passed
- focused mismatched-operator-source suite — passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan=8 committed from assertion call sites
