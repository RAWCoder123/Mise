# Per-line receive put-away (soft-seq ready 2026-12-11)

Ready PR branch: `cursor/mise-receive-per-line-putaway-soft-seq-ready`
Draft tip: https://github.com/RAWCoder123/Mise/pull/1102
Original draft lineage: https://github.com/RAWCoder123/Mise/pull/234

## Soft-seq

Stacked on ready **#1699** (receive/waste station attribution, itself stacked on
#1698 canonical conversion display + #1697 storage locations + #1690–#1696
prediction-fact tip chain) because per-line put-away extends the shared Orders
receive UI, delivery domain builder, deliveries application path, and i18n
catalog already present on that tip. Cherry-pick of `a0948542` auto-merged
cleanly; default put-away station attribution and Inventory detail conversion /
transfer chrome remain intact beside per-line overrides.

## Behavior

1. Default put-away station still applies to every receive line.
2. When the reviewed send payload has two or more lines, each line gets an
   override chooser so walk-in and line stock can land in different stations.
3. Changing the default clears overrides that still matched the previous default.
4. Domain `resolveDeliveryLineStorageLocationId` prefers per-line map entries
   over the shared default; unresolved stations omit `storageLocationId`.
5. Application `receiveSupplierOrderDelivery` accepts
   `storageLocationIdsByItemId` with shared default fallback.

## Out of scope

- Quantity editing / discrepancy checklist / durable order-line receive
- Rejecting zero-quantity non-transfer ledger movements (#1119) — still needs
  explicit `event_type=transfer` exemption recon against #1697/#1699
- Changing prediction-fact formulas or canonical conversion display
- Purchase-unit operator quantities (#1688) — parallel ready tip; reconcile on merge

## Verification

- `npm run typecheck`
- Focused: `tests/supplierDeliveryPutaway.test.ts`, `tests/ordersUi.test.ts` (9/9)
- `npm test` (see ready-cut commit notes)
- `npm run security:static` / `security:backend`

## Classification

Controlled pilot-ready inventory operations tip. Not App Store submission-ready.
Supersedes draft #1102 for merge (do not also merge #1102 or stale #234).
