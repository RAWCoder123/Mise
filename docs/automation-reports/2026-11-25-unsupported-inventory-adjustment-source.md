# Unsupported inventory adjustment source allowlist

Date: 2026-12-05  
Branch: `cursor/mise-adjustment-source-allowlist-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1268

## Gap

`public.record_inventory_event` accepted any trimmed `p_source` for
`event_type = 'adjustment'`. Production manager adjustments stamp exactly
`operator_adjustment`. A manager JWT could mint `adjustment` + `manual` /
`demo_adjustment` / case variants, move on-hand with a signed delta, raise
operational Activity, and forge write-path provenance.

## Change

- Domain: reject `unsupported_adjustment_source` unless source is exactly
  `operator_adjustment` (trim, no case fold).
- Additive BEFORE INSERT trigger
  `private.reject_unsupported_inventory_adjustment_source` with the same rule.
- Transport maps hosted `22023` message containing `adjustment source`.
- pgTAP plan=8 from assertion call sites.

## Alone-OK

Orthogonal to usage-source #1267, other source allowlists, usage/adjustment
evidence #396, and purchase-line tips.

## Verification

- `npm run typecheck` — passed
- focused adjustment-source suite — passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan=8 committed from assertion call sites
