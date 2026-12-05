# Unsupported inventory stockout source allowlist

Date: 2026-12-05  
Branch: `cursor/mise-stockout-source-allowlist-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1266

## Gap

`public.record_inventory_event` accepted any trimmed `p_source`. Production
stockout mutations only stamp `operator_stockout`. A manager JWT could append
stockout with an arbitrary source, zero on-hand, and forge write-path provenance.

## Change

- Domain rejects `unsupported_stockout_source` unless source is exactly
  `operator_stockout`.
- Additive BEFORE INSERT trigger on every write path.
- Transport maps hosted `22023` message containing `stockout source`.
- pgTAP plan=8 from assertion call sites.

## Alone-OK

Orthogonal to stockout-reason #1271/#1541, other source allowlists, and
purchase-line tips.

## Verification

- `npm run typecheck` — passed
- focused stockout-source suite — passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan=8 committed from assertion call sites
