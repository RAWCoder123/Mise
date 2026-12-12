# Storage locations + ledgered station transfers (soft-seq ready 2026-12-11)

Ready PR branch: `cursor/mise-storage-locations-transfer-soft-seq-ready`
Draft tip: https://github.com/RAWCoder123/Mise/pull/1100
Supersedes conflicting tip: https://github.com/RAWCoder123/Mise/pull/215

## Soft-seq

Stacked on ready **#1696** (forecast confidence + history sample days + mapped
today usage + baseline daily usage + demand intensity + suggested order qty +
expected near-term usage) because storage transfer UI shares Inventory detail,
catalog copy, and `types/mise.ts` with that prediction-fact stack. Cherry-pick
of `9c5e56de` auto-merged cleanly; all seven prediction facts remain present
alongside transfer + add-station UI.

## Behavior

- Managers create named stations; staff transfer between stations.
- Restaurant on-hand (`inventory_items.current_quantity`) stays planning authority.
- Transfers move `inventory_location_balances` only and append quantity-0
  `inventory_events` (`event_type=transfer`) so projection cannot inflate stock.
- Migration `20261105010000_storage_locations_and_transfer.sql` is RPC-only writes
  with member SELECT; activity allowlist includes `inventory_transfer_recorded`
  without dropping purchase-line vocabulary.

## Unlocks

- Station attribution tips (#1101/#1102 / receive putaway / waste station)
- Zero-qty transfer contract work blocked behind #1119

## Out of scope

- Receive putaway / waste station attribution (contested receive stacks)
- Changing prediction-fact formulas from #1690–#1696
- Purchase-unit operator quantities (#1688) — parallel ready tip; reconcile on merge

## Verification

- `npm run typecheck`
- Focused `tests/inventoryTransfer.test.ts` + storage security pin + forecast confidence
- `npm test` (719 pass / 0 fail / 7 cancelled inherited harness skips)
- `npm run security:static` / `security:backend` / `design:static`

## Classification

Controlled pilot-ready inventory operations tip. Not App Store submission-ready.
