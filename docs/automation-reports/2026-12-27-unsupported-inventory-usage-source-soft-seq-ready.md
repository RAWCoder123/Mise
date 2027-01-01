# Soft-seq ready cut: unsupported inventory usage sources

Date: 2026-12-27 07:00Z  
Alone-OK / main tip superseded: **#1546** (ready re-cut of draft **#1267**)  
Soft-seq ready PR branch: `cursor/mise-usage-source-allowlist-soft-seq-ready`  
Stacked on tip **#1853** @ `f653a2a6` (`cursor/mise-stockout-source-allowlist-soft-seq-ready`)

## Change

Cherry-pick of `880f1fb7` onto tip #1853:

- Domain rejects usage ledger sources that are not exactly `operator_usage`
  (`unsupported_usage_source`). Case-variant `Operator_Usage` settles as tip
  `mismatched_operator_source` first; non-operator forgeries (`manual`,
  `demo_usage`) still hit this allowlist.
- Additive BEFORE INSERT trigger enforces the same exact message on every write
  path without redeclaring `record_inventory_event`.
- Transport maps hosted `22023` “usage source” ahead of tip length / slug /
  generic evidence matchers (and after tip stockout-source / waste-source /
  noop_stockout matchers) so the device outbox settles terminally.
- Migration renamed `20261125200000` → `20261211000000` past tip stockout-source
  stamp `20261210990000`.
- Domain usage allowlist is evaluated after tip mismatched-operator +
  receipt/correction/transfer/waste/stockout allowlists and before tip
  source-slug evidence.
- Soft-seq recon: dedicated TS/pgTAP `Operator_Usage` expects tip mismatched
  operator message; dedicated waste accept path stamps tip allowlisted
  `reasonCode: spoilage`.
- Tip far-past / future-dated clock suite stamps `operator_usage` for usage
  rows so this allowlist does not claim those fixtures before the clock guard.
- Max-length identity boundary fixture moves from usage to adjustment so the
  usage allowlist does not reject an 80-character free-form source under test.

## Soft contested / Alone-OK

- Tip already has companion inventory_events BEFORE INSERT tips (receipt
  source, correction source, transfer source, waste source, stockout source,
  mismatched operator_*, waste reason, source/reason slug, evidence bounds,
  etc.). This tip adds an orthogonal usage source allowlist trigger only.
- Contested with sibling adjustment-source #1547 and stockout-reason #1541
  (only with UI #366) after those land without soft-seq stamps — soft-seq here
  keeps Alone-OK with tip #1853.
- Non-usage labels remain unconstrained by this guard.
- Tip usage writers already stamp `operator_usage` via
  `requireInventoryOperation`, so production Record usage stays green.

## Verification plan (from source, not from a run)

- TS `assert.*` call sites in `tests/unsupportedInventoryUsageSource.test.ts`:
  **27**.
- pgTAP plan from assertion call sites in
  `unsupported_inventory_usage_source.test.sql`: **8**.

## Verification results

- `npm run typecheck` — passed
- dedicated `tests/unsupportedInventoryUsageSource.test.ts` — 5/5 passed
  (TS `assert.*` call sites from source: **27**)
- related allowlist/ledger/transport suites — 69/69 passed
- `npm test` — 1424 total / 1417 pass / 0 fail / 7 cancelled (inherited
  `recalculationCycles` withTimeout harness)
- `npm run security:static` / `security:backend` / `design:static` — passed
- `npm run supabase:test` — Docker unavailable this run; pgTAP plan=8 committed
  from assertion call sites

## Classification

Controlled pilot integrity hardening. Does not change App Store / founder blockers.
Supersedes #1546 when this soft-seq PR merges; do not also merge #1546.
