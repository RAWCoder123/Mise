# Soft-seq ready: unmatched invoice-credit findings (2026-12-19 00:00Z)

Ready soft-seq cut of alone-OK **#1560** (and draft **#1258**) onto tip **#1727**.

## Stack

- Soft-seq base tip: **#1727** `cursor/mise-confirmation-delivery-date-apply-soft-seq-ready` @ `a3f45fca`
- Ready branch: `cursor/mise-unmatched-credit-findings-soft-seq-ready`
- Supersedes: alone-OK **#1560** and draft **#1258** (do not also merge those; close when this merges)

## Change

- Domain `buildDailyOperationalBrief` accepts optional restaurant-scoped `purchaseLineNets` and emits one Up-next `cost` finding when any net has `unmatchedCredit: true`
- Evidence is bounded (`data_gap`, max 5), deterministic, and never invents a match across wording
- Application `findings` + `operatingBrief` load `fetchPurchaseLineNetByItem`; a failed read omits the input (unknown) rather than claiming there are no unmatched credits

## Recon

- Cherry-pick of `fdb98e17` + `06b1e789` onto tip `#1727` auto-merged with no conflicts
- No migration
- Orthogonal to tip delivery/receipt/ledger stack through #1727; does not change purchase authority or netting rules

## Verification

- Assertion call sites counted from source (diff): **15**
- `npm run typecheck`
- focused `tests/operationalFindings.test.ts` — 12/12
- `npm test` — see verification commit
- `npm run security:static` + `security:backend`
- `npm run design:static`

## Paths

- `services/domain/operationalFindings.ts`
- `services/application/findings.ts`
- `services/application/operatingBrief.ts`
- `tests/operationalFindings.test.ts`
- `docs/automation-reports/2026-11-25-unmatched-credit-findings.md`
- `docs/automation-reports/2026-12-19-unmatched-credit-findings-soft-seq-ready.md`
