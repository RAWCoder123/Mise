# Unsupported inventory adjustment source allowlist

Date: 2026-12-27  
Superseded for merge by soft-seq ready cut:
`docs/automation-reports/2026-12-27-unsupported-inventory-adjustment-source-soft-seq-ready.md`

Alone-OK / main tip **#1547** (`cursor/mise-adjustment-source-allowlist-ready`)
remains the origin of this change; soft-seq onto tip **#1854** is the merge
vehicle.

## Gap

`public.record_inventory_event` accepted any trimmed `p_source` for
`event_type = 'adjustment'`. Production adjustment mutations stamp exactly
`operator_adjustment`. A manager JWT could mint `adjustment` + `manual` /
`demo_adjustment` / case variants, move on-hand with a signed delta, raise
operational Activity, and forge write-path provenance.

## Change

- Domain: reject `unsupported_adjustment_source` unless source is exactly
  `operator_adjustment` (trim, no case fold).
- Additive BEFORE INSERT trigger
  `private.reject_unsupported_inventory_adjustment_source` with the same rule.
- Transport maps hosted `22023` message containing `adjustment source`.
- Soft-seq migration stamp: `20261211010000`.
- pgTAP plan=8 from assertion call sites.

## Alone-OK

Orthogonal to tip usage/waste/stockout/receipt/correction/transfer source
allowlists and usage/adjustment evidence siblings.
