# Unsupported inventory usage source allowlist

Date: 2026-12-05  
Branch: `cursor/mise-usage-source-allowlist-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1267

## Gap

`public.record_inventory_event` accepted any trimmed `p_source` (1–80 chars).
Production usage mutations only stamp `operator_usage` via
`requireInventoryUsage`. An authenticated owner/admin/manager could append
usage with an arbitrary source (`manual`, `receiving`, `demo_usage`, case
variants), decrease on-hand, raise operational Activity, and forge Activity /
history write-path provenance.

## Change

- Domain rejects `unsupported_usage_source` unless source is exactly
  `operator_usage` (trimmed, no case folding).
- Additive BEFORE INSERT trigger
  `private.reject_unsupported_inventory_usage_source` enforces the same rule on
  every write path.
- Transport maps the hosted `22023` message containing `usage source` ahead of
  generic matchers so outbox settles as a terminal reason.
- pgTAP plan=8 from assertion call sites.

## Alone-OK

Orthogonal to adjustment-source #1268, stockout/waste/receipt/transfer
source allowlists, usage/adjustment evidence #396, and purchase-line tips.
Demo seed `demo_usage` stays in-memory and never hits hosted `inventory_events`.

## Verification

- `npm run typecheck` — passed
- focused usage-source + ledger suite — passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan=8 committed from assertion call sites
