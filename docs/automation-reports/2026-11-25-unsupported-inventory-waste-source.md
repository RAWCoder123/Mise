# Unsupported inventory waste source allowlist

Date: 2026-12-05  
Branch: `cursor/mise-waste-source-allowlist-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1265

## Gap

`public.record_inventory_event` accepted any trimmed `p_source`. Production
waste mutations only stamp `operator_waste`. A manager JWT could append waste
with an arbitrary source, move on-hand, feed waste analysis, and forge
write-path provenance.

## Change

- Domain rejects `unsupported_waste_source` unless source is exactly
  `operator_waste`.
- Additive BEFORE INSERT trigger on every write path.
- Transport maps hosted `22023` message containing `waste source`.
- pgTAP plan=8 from assertion call sites.

## Alone-OK

Orthogonal to waste-reason #1270/#1540, other source allowlists, and
purchase-line tips.

## Verification

- `npm run typecheck` — passed
- focused waste-source + deliveryHistory suite — passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan=8 committed from assertion call sites
