# Verified canonical conversion display (soft-seq ready 2026-12-11)

Ready PR branch: `cursor/mise-canonical-conversion-display-soft-seq-ready`
Draft tip: https://github.com/RAWCoder123/Mise/pull/1611
Original draft lineage: https://github.com/RAWCoder123/Mise/pull/335

## Soft-seq

Stacked on ready **#1697** (storage locations + ledgered station transfers, itself
stacked on the #1690–#1696 prediction-fact tip chain) because conversion display
shares Inventory detail and i18n catalog keys with that stack. Cherry-pick of
`8798542a` required a one-line import reconcile: keep storage/transfer permission
helpers from #1697 and add `resolveVerifiedCanonicalConversion`.

## Behavior

- When an inventory item is verified and carries a finite positive
  `canonical_quantity_per_unit`, inventory detail shows
  `Verified conversion: 1 {purchase unit} = {factor} {g|ml|each}` (EN/ES/ZH).
- Falls back to the prior unit-letter-only copy when verified but the factor is
  missing or invalid (never invents grams/ml/each).
- Presentation helper is fail-closed on draft/rejected/expired verification,
  non-finite factors, blank purchase units, and null items.
- Complements open verification-form tips; does not add verification writes.

## Out of scope

- Verification write path / form (#187 lineage)
- Purchase-unit correction write paths
- Changing storage transfer or prediction-fact behavior from #1690–#1697

## Verification

- `tests/inventoryCanonicalConversionPresentation.test.ts`
- `tests/inventoryCanonicalConversionUi.test.ts`
- `npm run typecheck`
- Focused conversion tests + broader `npm test` as available

## Classification

Controlled pilot-ready inventory clarity tip. Not App Store submission-ready.
