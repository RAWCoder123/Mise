# Unsupported inventory transfer source allowlist

Date: 2026-12-05  
Branch: `cursor/mise-transfer-source-allowlist-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1269

## Gap

`public.record_inventory_event` accepted any trimmed `p_source` for transfer.
Production `transfer_inventory` stamps exactly `transfer_inventory`. A manager
JWT could mint transfer with forged sources and move on-hand under forged
write-path provenance.

## Change

- Domain: reject `unsupported_transfer_source` unless source is exactly
  `transfer_inventory`.
- Additive BEFORE INSERT trigger with the same rule.
- Transport maps hosted `22023` message containing `transfer source`.
- pgTAP plan=8 from assertion call sites.

## Alone-OK

Orthogonal to transfer-reason #1276/#1544, quantity_moved #1278, location
#1277 (after #1100), and purchase-line tips.

## Verification

- `npm run typecheck` — passed
- focused transfer-source suite — passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan=8 committed from assertion call sites
