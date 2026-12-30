# Soft-seq ready cut: unsupported inventory waste sources

Date: 2026-12-27 05:00Z  
Alone-OK / main tip superseded: **#1551** (ready re-cut of draft **#1265**)  
Soft-seq ready PR branch: `cursor/mise-waste-source-allowlist-soft-seq-ready`  
Stacked on tip **#1851** @ `b69003fd` (soft-seq HEAD `e7efc843`) (`cursor/mise-supplier-delivery-canonical-receipt-soft-seq-ready`)

## Change

Cherry-pick of `564dfec0` onto tip #1851:

- Domain rejects waste ledger sources that are not exactly `operator_waste`
  (`unsupported_waste_source`). Case-variant `Operator_Waste` settles as tip
  `mismatched_operator_source` first; non-operator forgeries (`manual`,
  `demo_waste`) still hit this allowlist.
- Additive BEFORE INSERT trigger enforces the same exact message on every write
  path without redeclaring `record_inventory_event`.
- Transport maps hosted `22023` “waste source” ahead of tip waste-reason
  matchers and the generic evidence matcher so the device outbox settles
  terminally.
- Migration renamed `20261125180000` → `20261210980000` past tip supplier
  delivery putaway purchase-unit stamp `20261210970000`.
- Domain waste allowlist is evaluated after tip mismatched-operator +
  receipt/correction/transfer allowlists and before tip source-slug evidence.
- Soft-seq recon stamps tip allowlisted `reasonCode: spoilage` on dedicated
  TS/pgTAP waste accept fixtures so tip waste-reason evidence does not claim
  forged/accept paths first; pgTAP `Operator_Waste` expects tip mismatched
  operator message.
- Tip far-past / future-dated clock suite stamps `operator_waste` for waste
  rows so this allowlist does not claim those fixtures before the clock guard.
- Demo waste timezone suite stamps `operator_waste` (was `manual_adjustment`).

## Soft contested / Alone-OK

- Tip already has companion inventory_events BEFORE INSERT tips (receipt
  source, correction source, transfer source, mismatched operator_*, waste
  reason, source/reason slug, evidence bounds, etc.). This tip adds an
  orthogonal waste source allowlist trigger only.
- Contested with sibling source allowlists (#1552 stockout source, #1546/#1547
  usage/adjustment) after those land without soft-seq stamps — soft-seq here
  keeps Alone-OK with tip #1851.
- Non-waste labels remain unconstrained by this guard.
- Tip waste writers already stamp `operator_waste` via
  `requireInventoryOperation`, so production waste recording stays green.

## Verification plan (from source, not from a run)

- TS `assert.*` call sites in `tests/unsupportedInventoryWasteSource.test.ts`:
  **29**.
- pgTAP plan from assertion call sites in
  `unsupported_inventory_waste_source.test.sql`: **8**.

## Verification results

- `npm run typecheck` — passed
- dedicated `tests/unsupportedInventoryWasteSource.test.ts` — 5/5 passed
  (TS `assert.*` call sites from source: **29**)
- related allowlist/ledger/transport suites — 61/61 passed
- `npm test` — 1414 total / 1414 pass / 0 fail / 0 cancelled
- `npm run security:static` / `security:backend` / `design:static` — passed
- `npm run supabase:test` — Docker unavailable this run; pgTAP plan=8 committed
  from assertion call sites

## Classification

Controlled pilot integrity hardening. Does not change App Store / founder blockers.
Supersedes #1551 when this soft-seq PR merges; do not also merge #1551.
