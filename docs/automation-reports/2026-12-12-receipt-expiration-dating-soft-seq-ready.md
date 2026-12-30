# Receipt expiration dating soft-seq ready cut

Date: 2026-12-12  
Branch: `cursor/mise-receipt-expiration-dating-soft-seq-ready`  
Soft-seq base: tip **#1716** (`cursor/mise-supplier-delivery-schedule-soft-seq-ready` @ `6898edab`)  
Supersedes: draft **#1237**, alone-OK **#1539**

## Gap

Operators recording an ad-hoc inventory receipt could not attach a lot use-by
date. Without bounded `metadata.expires_on` evidence, FEFO and waste-risk
surfaces have no trustworthy receipt dating to consume.

## Change

Operators can optionally record a lot use-by date (`YYYY-MM-DD`) when logging an
ad-hoc inventory receipt from Log Delivery or Inventory detail. The date is
stored as bounded `metadata.expires_on` on the append-only inventory ledger,
validated by a fail-closed BEFORE INSERT trigger, and surfaced in delivery
history.

- Domain: `services/domain/receiptExpiration.ts`
- Client validation: optional `expiresOn` on `requireInventoryOperation` (receipts only), preserving tip storage-location and waste-reason metadata
- History: `DeliveryHistoryEntry.expiresOn` via soft-null metadata read
- UI: Log Delivery + Inventory detail receive field; EN/ES/zh-Hans
- Migration renamed to `20261110200000_receipt_expiration_dating.sql` (stacks after tip `20261110190000`)
- Tests: `tests/receiptExpiration.test.ts` (35 assertion call sites from source); pgTAP plan=4

## Soft-seq recon

Kept tip prediction facts + order-by/stockout/waste/put-away + lead-time/MOQ/shelf-life/safety-stock + on-hand valuation + reject-noop + supplier delivery schedules. Did not wrap `record_inventory_event` / `record_supplier_delivery`. Did not touch contested order-receive stacks (#670 / #1108 / #1109). Orthogonal to item-level `shelf_life_days`.

## Intentionally not in this tip

- Order Mark Received per-line expiration UI
- Inferring expires_on from shelf_life_days
- Waste-risk / Home / FEFO surfaces driven by lot dates

## Verification

- `npm run typecheck` — passed
- focused `tests/receiptExpiration.test.ts` + `tests/deliveryHistory.test.ts` + `tests/inventoryOperationValidation.test.ts` — 16/16
- `npm test` — 832 total / 825 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed
- Docker pgTAP source at `supabase/tests/database/receipt_expiration_dating.test.sql` (plan=4 from assertion call sites)
