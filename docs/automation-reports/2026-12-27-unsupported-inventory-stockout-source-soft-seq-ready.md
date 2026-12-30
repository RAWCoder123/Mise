# Soft-seq ready cut: unsupported inventory stockout sources

Date: 2026-12-27 06:00Z  
Alone-OK / main tip superseded: **#1552** (ready re-cut of draft **#1266**)  
Soft-seq ready PR branch: `cursor/mise-stockout-source-allowlist-soft-seq-ready`  
Stacked on tip **#1852** @ `cf1b3500` (`cursor/mise-waste-source-allowlist-soft-seq-ready`)

## Change

Cherry-pick of `f42f6cac` onto tip #1852:

- Domain rejects stockout ledger sources that are not exactly `operator_stockout`
  (`unsupported_stockout_source`). Case-variant `Operator_Stockout` settles as tip
  `mismatched_operator_source` first; non-operator forgeries (`manual`,
  `demo_stockout`) still hit this allowlist.
- Additive BEFORE INSERT trigger enforces the same exact message on every write
  path without redeclaring `record_inventory_event`.
- Transport maps hosted `22023` “stockout source” ahead of tip length / slug /
  generic evidence matchers (and after tip noop_stockout / waste-source matchers)
  so the device outbox settles terminally.
- Migration renamed `20261125190000` → `20261210990000` past tip waste-source
  stamp `20261210980000`.
- Domain stockout allowlist is evaluated after tip mismatched-operator +
  receipt/correction/transfer/waste allowlists and before tip source-slug
  evidence.
- Soft-seq recon: dedicated TS/pgTAP `Operator_Stockout` expects tip mismatched
  operator message; dedicated waste accept path stamps tip allowlisted
  `reasonCode: spoilage`.
- Tip far-past / future-dated clock suite stamps `operator_stockout` for stockout
  rows so this allowlist does not claim those fixtures before the clock guard.

## Soft contested / Alone-OK

- Tip already has companion inventory_events BEFORE INSERT tips (receipt
  source, correction source, transfer source, waste source, mismatched
  operator_*, waste reason, source/reason slug, evidence bounds, etc.). This tip
  adds an orthogonal stockout source allowlist trigger only.
- Contested with sibling source allowlists (#1546/#1547 usage/adjustment) and
  stockout-reason #1541 (only with UI #366) after those land without soft-seq
  stamps — soft-seq here keeps Alone-OK with tip #1852.
- Non-stockout labels remain unconstrained by this guard.
- Tip stockout writers already stamp `operator_stockout` via
  `requireInventoryOperation`, so production Mark stockout stays green.

## Verification plan (from source, not from a run)

- TS `assert.*` call sites in `tests/unsupportedInventoryStockoutSource.test.ts`:
  **28**.
- pgTAP plan from assertion call sites in
  `unsupported_inventory_stockout_source.test.sql`: **8**.

## Verification results

- `npm run typecheck` — passed
- dedicated `tests/unsupportedInventoryStockoutSource.test.ts` — 5/5 passed
  (TS `assert.*` call sites from source: **28**)
- related allowlist/ledger/transport suites — 62/62 passed
- `npm test` — 1419 total / 1412 pass / 0 fail / 7 cancelled (inherited
  `recalculationCycles` withTimeout harness)
- `npm run security:static` / `security:backend` / `design:static` — passed
- `npm run supabase:test` — Docker unavailable this run; pgTAP plan=8 committed
  from assertion call sites

## Classification

Controlled pilot integrity hardening. Does not change App Store / founder blockers.
Supersedes #1552 when this soft-seq PR merges; do not also merge #1552.
