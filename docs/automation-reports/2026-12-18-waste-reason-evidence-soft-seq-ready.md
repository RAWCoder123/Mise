# Inventory waste reason evidence soft-seq ready cut

Date: 2026-12-18  
Branch: `cursor/mise-waste-reason-evidence-soft-seq-ready`  
Soft-seq base: tip **#1718** (`cursor/mise-reject-future-dated-ledger-soft-seq-ready` @ `7231c78e`)  
Supersedes: alone-OK **#1540** (and draft **#1270** when that is still open)

## Gap

Hosted `record_inventory_event` already accepts waste for owner/admin/manager/staff
and projects it onto on-hand. Tip already ships the product taxonomy in
`services/domain/wasteReasonCodes.ts` and normalizes operator input in
`miseValidation`, but the ledger and database still accepted missing or forged
`reason_code` values. A manager or staff JWT could therefore rewrite on-hand
under waste semantics without comparable audit categories.

## Change

- Domain: `validateWasteEvidence` on tip `wasteReasonCodes` (no parallel
  `inventoryWasteEvidence` module). `acceptInventoryEvent` rejects
  `waste_requires_reason` / `invalid_waste_reason` after clock and quantity
  guards so tip future-dated / far-past / zero-quantity waste rejection order
  stays stable.
- Exact stored codes only (no case/space normalization at the ledger/DB
  boundary) so the BEFORE INSERT trigger and NOT VALID CHECK agree.
- Additive BEFORE INSERT tip + NOT VALID CHECK
- Migration renamed to `20261110220000_inventory_waste_reason_evidence.sql`
  (alone-OK `20261125230000` sits after an unused future stamp; tip tip is
  `20261110210000`)
- Transport maps hosted `22023` waste-reason messages ahead of the generic
  evidence matcher
- pgTAP plan=8 from assertion call sites
- `tests/deliveryHistory.test.ts` stamps allowlisted `spoilage` on its waste
  fixture

## Soft-seq recon

Kept tip prediction facts + order-by/stockout/waste/put-away + lead-time/MOQ/
shelf-life/safety-stock + on-hand valuation + reject-noop + supplier delivery
schedules + receipt expiration dating + reject-future-dated ledger events.
Reused tip `WASTE_REASON_CODES` instead of duplicating the allowlist. Did not
wrap `record_inventory_event` / `record_supplier_delivery`. Did not touch
contested order-receive stacks (#670 / #1108 / #1109) or `miseValidation`
(operator blank reason remains optional at the client boundary and fails closed
at ledger/DB).

## Verification

- `npm run typecheck` — passed
- focused waste-evidence + deliveryHistory + inventoryLedger + wasteReasonCodes — 23/23
- `npm test` — 842 total / 835 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed
- Docker pgTAP source at `supabase/tests/database/inventory_waste_reason_evidence.test.sql`
  (plan=8 from assertion call sites)
