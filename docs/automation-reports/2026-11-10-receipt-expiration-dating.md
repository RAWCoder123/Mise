# Receipt expiration dating (ad-hoc receive)

Date: 2026-12-05  
Branch: `cursor/mise-receipt-expiration-dating-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1237

## Gap

Operators recording an ad-hoc inventory receipt could not attach a lot use-by
date. Without bounded `metadata.expires_on` evidence, FEFO and waste-risk
surfaces have no trustworthy receipt dating to consume.

## Change

Operators can optionally record a lot use-by date (`YYYY-MM-DD`) when logging an
ad-hoc inventory receipt from Log Delivery or Inventory detail. The date is
stored as bounded `metadata.expires_on` on the append-only inventory ledger and
surfaced in delivery history. Invalid or out-of-range values fail closed.

- Domain: `services/domain/receiptExpiration.ts`
- Client validation: optional `expiresOn` on `requireInventoryOperation` (receipts only)
- History: `DeliveryHistoryEntry.expiresOn` via soft-null metadata read
- UI: Log Delivery + Inventory detail receive field; EN/ES/zh-Hans
- Migration: `20261110171000_receipt_expiration_dating.sql` BEFORE INSERT trigger
- Tests: `tests/receiptExpiration.test.ts` (8 tests; 35 assertion call sites from source); pgTAP plan=4

## Alone-OK

Orthogonal to open order-receive stacks (#670 / #1109 / #1111) and item-level
`shelf_life_days` (#1117). Does not wrap `record_inventory_event` /
`record_supplier_delivery`. Soft additive with inventory evidence-bounds /
reason-slug / source-slug ready tips (#1536–#1538).

## Intentionally not in this tip

- Order Mark Received per-line expiration UI (waits on #670 discrepancy checklist)
- Inferring expires_on from shelf_life_days
- Waste-risk / Home / FEFO surfaces driven by lot dates (later, after this lands)

## Verification

- `npm run typecheck` — passed
- focused `tests/receiptExpiration.test.ts` — 8/8 passed
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan=4 committed from assertion call sites
