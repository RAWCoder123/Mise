# Delivery history source labels soft-seq ready cut

Date: 2026-12-18  
Branch: `cursor/mise-delivery-history-source-labels-soft-seq-ready`  
Soft-seq base: tip **#1721** (`cursor/mise-supplier-delivery-receipt-provenance-soft-seq-ready` @ `67eb6455`)  
Supersedes: alone-OK **#1595** (and draft **#1244** when that is still open)

## Gap

Log Delivery history treated every ledger receipt as the same quantity row.
Operators could not tell an ad-hoc `operator_receipt` from an order-path
`supplier_delivery`, even when metadata already carried `supplierName`.

## Change

- Domain: `services/domain/deliveryHistorySource.ts` classifies receipt sources
  and soft-reads `metadata.supplierName`
- Merge: `DeliveryHistoryEntry` carries `sourceKind` + `supplierName` alongside
  tip `expiresOn`
- UI: history cards show a localized source badge and optional supplier line
  (EN / ES / zh-Hans), preserving tip use-by dating
- Tests: classification + merge source preservation

## Soft-seq recon

Kept tip prediction facts + order-by/stockout/waste/put-away + lead-time/MOQ/
shelf-life/safety-stock + on-hand valuation + reject-noop + supplier delivery
schedules + receipt expiration dating + reject-future-dated + waste reason
evidence + receipt source allowlist + supplier delivery receipt provenance.
Reused tip `OPERATOR_RECEIPT_SOURCE` / `SUPPLIER_DELIVERY_RECEIPT_SOURCE`
instead of parallel history constants. Tip default receipt fixture is already
`operator_receipt`, so syncing assertions expect that sourceKind (not legacy
`receiving` → `other`). Supplier-delivery history fixture stamps a UUID
`sourceReference` so tip provenance accepts the row. Did not stamp durable
`supplier_id` (#1593 / #1594). Did not touch contested order-receive stacks
(#670 / #1108 / #1109).

## Verification

- `npm run typecheck` — passed
- focused `tests/deliveryHistorySource.test.ts` + `tests/deliveryHistory.test.ts`
  — 7/7
- Assertion call sites counted from source: **37**
- `npm test` — 856 total / 849 pass / 0 fail / 7 cancelled (inherited
  recalculationCycles withTimeout)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed
