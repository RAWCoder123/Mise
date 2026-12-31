# Soft-seq ready cut: inventory correction note evidence

Date: 2026-12-27 10:00Z  
Alone-OK / main tip superseded: **#1548** (ready re-cut of draft **#1273**)  
Soft-seq ready PR branch: `cursor/mise-correction-note-evidence-soft-seq-ready`  
Stacked on tip **#1856** @ `e7d196bc` (`cursor/mise-transfer-quantity-moved-evidence-soft-seq-ready`)

## Change

Cherry-pick of `1459ddb9` onto tip #1856:

- Domain rejects correction ledger rows without a non-empty trimmed
  `metadata.note` (`correction_requires_note`).
- Additive BEFORE INSERT trigger enforces the same exact message on every write
  path without redeclaring `record_inventory_event`.
- Transport maps hosted `22023` “correction events require a note” ahead of the
  generic “evidence” matcher (and after tip reason-slug / transfer / allowlist
  matchers) so the device outbox settles terminally.
- Migration renamed `20261126010000` → `20261211030000` past tip quantity_moved
  stamp `20261211020000`.
- Domain correction-note evidence is evaluated after tip clock / quantity /
  bounds / transfer / waste / reason / supplier guards so tip rejection order for
  future-dated, far-past, zero-quantity, oversized, and unsupported-source
  correction fixtures stays stable without note stamps.
- Soft-seq recon: tip correction accept fixtures (ledger, correction-source,
  supersede-target TS + pgTAP) stamp non-empty notes so tip source/supersede
  BEFORE INSERT tips still surface their messages (note tip sorts alphabetically
  before them); dedicated waste accept stamps tip allowlisted `spoilage`.

## Soft contested / Alone-OK

- Tip already has companion inventory_events BEFORE INSERT tips (quantity_moved,
  transfer location, receipt/correction/transfer/waste/stockout/usage/adjustment
  source allowlists, mismatched operator_*, waste reason, source/reason slug,
  evidence bounds, etc.). This tip adds an orthogonal non-empty correction note
  metadata guard only.
- Orthogonal to correction-reason #1274/#1542, correction-source #1272/#1843 tip
  stack, other-reason-note #1275/#1543, and blank source_reference #1282/#1517.
- Contested with sibling stockout-reason #1541 only with UI #366 after that
  lands without soft-seq stamps — soft-seq here keeps Alone-OK with tip #1856.

## Verification plan (from source, not from a run)

- TS `assert.*` call sites in `tests/inventoryCorrectionEvidence.test.ts`:
  **38**.
- pgTAP plan from assertion call sites in
  `inventory_correction_note_evidence.test.sql`: **8**.

## Verification results

- `npm run typecheck` — passed
- dedicated `tests/inventoryCorrectionEvidence.test.ts` — 7/7 passed
  (TS `assert.*` call sites from source: **38**)
- related correction/ledger/transport/allowlist/slug suites — 114/114 passed
- `npm test` — 1445 total / 1438 pass / 0 fail / 7 cancelled (inherited
  `recalculationCycles` withTimeout harness; +7 dedicated vs tip #1856)
- `npm run security:static` / `security:backend` / `design:static` — passed
- `npm run supabase:test` — Docker unavailable this run; pgTAP plan=8 committed
  from assertion call sites

## Classification

Controlled pilot integrity hardening. Does not change App Store / founder blockers.
Supersedes #1548 when this soft-seq PR merges; do not also merge #1548.
Final HEAD: `bbc915a4`
