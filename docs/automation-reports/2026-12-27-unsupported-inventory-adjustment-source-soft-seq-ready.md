# Soft-seq ready cut: unsupported inventory adjustment sources

Date: 2026-12-27 08:00Z  
Alone-OK / main tip superseded: **#1547** (ready re-cut of draft **#1268**)  
Soft-seq ready PR branch: `cursor/mise-adjustment-source-allowlist-soft-seq-ready`  
Final HEAD: `940078d1`  
Stacked on tip **#1854** @ `fb1762d9` (`cursor/mise-usage-source-allowlist-soft-seq-ready`)

## Change

Cherry-pick of `7c0e00f3` onto tip #1854:

- Domain rejects adjustment ledger sources that are not exactly
  `operator_adjustment` (`unsupported_adjustment_source`). Case-variant
  `Operator_Adjustment` settles as tip `mismatched_operator_source` first;
  non-operator forgeries (`manual`, `demo_adjustment`) still hit this allowlist.
- Additive BEFORE INSERT trigger enforces the same exact message on every write
  path without redeclaring `record_inventory_event`.
- Transport maps hosted `22023` “adjustment source” ahead of tip length / slug /
  generic evidence matchers (and after tip usage-source / stockout-source /
  waste-source / noop_stockout matchers) so the device outbox settles terminally.
- Migration renamed `20261125210000` → `20261211010000` past tip usage-source
  stamp `20261211000000`.
- Domain adjustment allowlist is evaluated after tip mismatched-operator +
  receipt/correction/transfer/waste/stockout/usage allowlists and before tip
  source-slug evidence.
- Soft-seq recon: dedicated TS/pgTAP `Operator_Adjustment` expects tip
  mismatched operator message; dedicated waste accept path stamps tip
  allowlisted `reasonCode: spoilage`.
- Tip far-past / future-dated clock suites stamp `operator_adjustment` for
  adjustment rows so this allowlist does not claim those fixtures before the
  clock guard.
- Max-length identity boundary fixture keeps allowlisted `operator_adjustment`
  as source and proves max length on clientEventId / idempotencyKey (source
  MAX+1 remains covered by the reject-oversized path).
- Source-slug evidence soft-seq recon: free-form adjustment labels settle as
  tip `unsupported_adjustment_source` ahead of slug shape; padded
  ` operator_adjustment` still reaches `invalid_source_shape` because the
  allowlist compares trimmed source.

## Soft contested / Alone-OK

- Tip already has companion inventory_events BEFORE INSERT tips (receipt
  source, correction source, transfer source, waste source, stockout source,
  usage source, mismatched operator_*, waste reason, source/reason slug,
  evidence bounds, etc.). This tip adds an orthogonal adjustment source
  allowlist trigger only.
- Contested with sibling stockout-reason #1541 (only with UI #366) after that
  lands without soft-seq stamps — soft-seq here keeps Alone-OK with tip #1854.
- Non-adjustment labels remain unconstrained by this guard.
- Tip fixtures and the `operator_${eventType}` write-path convention already
  stamp `operator_adjustment`, so allowlisted adjustment rows stay green.

## Verification plan (from source, not from a run)

- TS `assert.*` call sites in `tests/unsupportedInventoryAdjustmentSource.test.ts`:
  **27**.
- pgTAP plan from assertion call sites in
  `unsupported_inventory_adjustment_source.test.sql`: **8**.

## Verification results

- `npm run typecheck` — passed
- dedicated `tests/unsupportedInventoryAdjustmentSource.test.ts` — 5/5 passed
  (TS `assert.*` call sites from source: **27**)
- related allowlist/ledger/transport/slug suites — 76/76 passed
- `npm test` — 1429 total / 1422 pass / 0 fail / 7 cancelled (inherited
  `recalculationCycles` withTimeout harness)
- `npm run security:static` / `security:backend` / `design:static` — passed
- `npm run supabase:test` — Docker unavailable this run; pgTAP plan=8 committed
  from assertion call sites

## Classification

Controlled pilot integrity hardening. Does not change App Store / founder blockers.
Supersedes #1547 when this soft-seq PR merges; do not also merge #1547.
