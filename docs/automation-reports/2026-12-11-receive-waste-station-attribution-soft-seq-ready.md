# Receive putaway + waste station attribution (soft-seq ready 2026-12-11)

Ready PR branch: `cursor/mise-receive-waste-station-attribution-soft-seq-ready`
Draft tip: https://github.com/RAWCoder123/Mise/pull/1101
Original draft lineage: https://github.com/RAWCoder123/Mise/pull/219

## Soft-seq

Stacked on ready **#1698** (verified canonical conversion display, itself stacked on
#1697 storage locations + #1690–#1696 prediction-fact tip chain) because receive
and waste station attribution shares Inventory detail, Orders receive UI, i18n
catalog keys, and storage-location demo/domain helpers with that stack.
Cherry-pick of `0b128d94` auto-merged cleanly; conversion display imports,
prediction facts, transfer card, and putaway/waste station choosers remain
present together.

## Behavior

1. Receive increases restaurant on-hand, lands the increase on Main, then moves
   it to the chosen non-Main station.
2. Waste validates the chosen station, reconciles Main-first, then attributes
   spoilage to that station.
3. Empty balances stay lazy unless a non-Main station is chosen.
4. Supplier-delivery receipts skip the attribution trigger to avoid double-credit.
5. Migration `20261105020000_receive_putaway_waste_station_attribution.sql` runs
   after `20261105010000_storage_locations_and_transfer.sql`.

## Unlocks

- Per-line put-away tip (#1102) soft-seq onto this ready tip
- Zero-qty transfer contract recon for #1119 (transfers remain quantity-0 ledger
  events; #1119 must exempt `event_type=transfer` before merge)

## Out of scope

- Per-line put-away chooser (#1102)
- Rejecting zero-quantity non-transfer ledger movements (#1119)
- Changing prediction-fact formulas or canonical conversion display from #1690–#1698
- Purchase-unit operator quantities (#1688) — parallel ready tip; reconcile on merge

## Verification

- `npm run typecheck`
- Focused: `tests/inventoryStationAttribution.test.ts`,
  `tests/inventoryTransfer.test.ts`, conversion presentation/UI,
  `tests/security.test.ts` (60/60)
- `npm test` — 733 pass / 0 fail / 7 cancelled (inherited harness skips)
- `npm run security:static` / `security:backend` / `design:static`

## Classification

Controlled pilot-ready inventory operations tip. Not App Store submission-ready.
Supersedes draft #1101 for merge (do not also merge #1101).
