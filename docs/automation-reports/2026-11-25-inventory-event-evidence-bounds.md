# Bound inventory event evidence fields (2026-11-25)

## Soft-seq ready cut (2026-12-27)

- Alone-OK / main tip superseded: **#1536** (ready re-cut of draft **#1261**)
- Stacked on tip **#1847** (`cursor/mise-reject-forged-approve-count-session-source-soft-seq-ready`)
- Cherry-pick of `79cecbc1` with conflict resolution in `inventoryLedger.ts` /
  `inventoryEventTransport.ts` (tip mise*/approve_count_session/length/
  mismatched-operator/receipt/correction/transfer/waste/supplier-delivery
  guards retained; oversized evidence after tip quantity guards and before tip
  transfer/waste/supplier evidence; transport oversized matchers ahead of tip
  waste-reason / length / generic evidence matchers)
- Migration renamed `20261125140000` → `20261210930000` past tip
  approve_count_session `20261210920000`
- Soft contested: tip already has companion inventory_events BEFORE INSERT tips
  and identity/quantity bounds; Alone-OK as orthogonal additional evidence-size
  trigger + CHECKs. Contested with sibling slug tips #1537/#1538 after those
  land without soft-seq stamps.
- Soft-seq fixture notes: operator_receipt pgTAP stamps tip
  `metadata.supplier_id`; oversized `reason_code` proved on receipt (not waste)
  because tip `inventory_events_waste_reason_evidence` sorts before this trigger
  and would mask the bounded-length message with `waste reason code is not
  allowed`.


## Gap

`inventory_events` capped `source`, `client_event_id`, and `idempotency_key`, but left
`metadata`, `source_reference`, and `reason_code` unbounded. An authenticated
owner/admin/manager could call `record_inventory_event` with megabyte-scale JSON or
free-text and permanently enlarge the append-only ledger—including
`supplier_delivery` receipts that skip Activity emission.

## Change

- Domain `acceptInventoryEvent` rejects oversized metadata / source_reference /
  reason_code so offline outbox paths settle without retry loops.
- Additive BEFORE INSERT trigger
  `private.reject_oversized_inventory_event_evidence` raises the same failures as
  `22023` for every insert path.
- Table CHECK constraints mirror the 8 KiB / 200 / 80 bounds as defense in depth.
- Transport maps the hosted messages to terminal outbox reasons ahead of the
  generic `evidence` matcher.

## Alone-OK

Does not overlap forged Mise attribution (#1260), supplier_delivery provenance
(#1259), count-session authority (#388/#393), correction supersede (#394/#395),
usage/adjustment evidence (#396), or the purchase-line invent stack.

## Verification

- `npm run typecheck`
- focused evidence-bounds / ledger / transport tests
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
