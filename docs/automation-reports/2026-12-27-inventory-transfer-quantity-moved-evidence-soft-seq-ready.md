# Soft-seq ready cut: inventory transfer quantity_moved evidence

Date: 2026-12-27 09:00Z  
Alone-OK / main tip superseded: **#1549** (ready re-cut of draft **#1278**)  
Soft-seq ready PR branch: `cursor/mise-transfer-quantity-moved-evidence-soft-seq-ready`  
Stacked on tip **#1855** @ `3a1d9264` (`cursor/mise-adjustment-source-allowlist-soft-seq-ready`)

## Change

Cherry-pick of `65297088` onto tip #1855:

- Domain rejects transfer ledger rows without a finite `metadata.quantity_moved`
  strictly greater than zero (`transfer_requires_quantity_moved`).
- Additive BEFORE INSERT trigger enforces the same exact message on every write
  path without redeclaring `record_inventory_event`.
- Transport maps hosted `22023` “transfer events require a positive
  quantity_moved” ahead of the generic “quantity” matcher (and after tip
  transfer-location matchers) so the device outbox settles terminally.
- Migration renamed `20261126060000` → `20261211020000` past tip adjustment
  stamp `20261211010000`.
- Domain quantity_moved evidence is evaluated after tip transfer-location
  evidence so location-gap fixtures keep settling as
  `transfer_requires_locations` / `invalid_transfer_locations` first.
- Soft-seq recon: dedicated TS/pgTAP quantity_moved fixtures stamp distinct hex
  UUID from/to location ids so tip location evidence does not claim them;
  tip zero-quantity transfer accept fixtures stamp `quantity_moved: 2`.

## Soft contested / Alone-OK

- Tip already has companion inventory_events BEFORE INSERT tips (transfer
  location, transfer source, receipt/correction/waste/stockout/usage/adjustment
  source allowlists, mismatched operator_*, waste reason, source/reason slug,
  evidence bounds, etc.). This tip adds an orthogonal positive
  `quantity_moved` metadata guard only.
- Orthogonal to transfer-reason #1276/#1544 (leave alone until scouted) and
  leave-alone #1119/#374 zero-quantity fights; does not force ledger
  `quantity = 0`.
- Contested with sibling stockout-reason #1541 only with UI #366 after that
  lands without soft-seq stamps — soft-seq here keeps Alone-OK with tip #1855.

## Verification plan (from source, not from a run)

- TS `assert.*` call sites in `tests/inventoryTransferQuantityMovedEvidence.test.ts`:
  **37**.
- pgTAP plan from assertion call sites in
  `inventory_transfer_quantity_moved_evidence.test.sql`: **9**.

## Verification results

- `npm run typecheck` — passed
- dedicated `tests/inventoryTransferQuantityMovedEvidence.test.ts` — 9/9 passed
  (TS `assert.*` call sites from source: **37**)
- related transfer/allowlist/ledger/transport/slug suites — 89/89 passed
- `npm test` — 1438 total / 1431 pass / 0 fail / 7 cancelled (inherited
  `recalculationCycles` withTimeout harness)
- `npm run security:static` / `security:backend` / `design:static` — passed
- `npm run supabase:test` — Docker unavailable this run; pgTAP plan=9 committed
  from assertion call sites

## Classification

Controlled pilot integrity hardening. Does not change App Store / founder blockers.
Supersedes #1549 when this soft-seq PR merges; do not also merge #1549.
Final HEAD: `b520e90bd8a83c38191f20940e46c5eef4f07657`
