# Soft-seq ready: Supplier spend timezone fail-closed (2026-12-19)

## Intent

Soft-seq alone-OK **#1584** (Fail closed supplier spend on invalid restaurant
timezones; draft tip **#1002**) onto tip **#1748**
(`cursor/mise-localized-currency-fail-closed-soft-seq-ready`).

## Defect

`buildSupplierSpendTrend` defaulted omitted `options.timeZone` to `"UTC"` and
passed empty or Unicode-padded IANA names into `toDateKeyInTimeZone`. Invalid
zones are caught there and fall back to `date.toISOString().slice(0, 10)`,
inventing a UTC calendar day for spend buckets.

At `2026-10-31T22:30:00.000Z`:

- valid `Asia/Tokyo` → `2026-11-01`
- omitted / empty / em-space-padded / invalid previously invented UTC →
  `2026-10-31`; now throws

Sibling waste analysis and supplier reliability already fail closed with Intl
validation on the raw timezone. Estimated-order supplier spend did not.

Invoice-line spend (`buildInvoiceSupplierSpendTrend`) dates from ledger
`transactionDate` strings and does not use this path.

## Recon

- Cherry-picked alone-OK commit `a4c2ce2e` onto tip #1748 `@ 2a7caeb5`.
- Tip had already evolved `supplierSpend.ts` for invoice-line grounding
  (#invoice supplier spend soft-seq). Conflict in
  `services/domain/supplierSpend.ts` and `tests/supplierSpend.test.ts`.
- Resolution kept tip helpers (`pointLimit` / `finalizeTrendPoints` /
  invoice + resolve APIs) and replaced `options.timeZone ?? "UTC"` with
  `requireRestaurantTimeZone(options.timeZone)` inside
  `buildSupplierSpendTrend` only. Preserved tip invoice tests and appended the
  fail-closed inventing proofs. No migrations.
- Application path `fetchSupplierSpendTrend` already passes
  `restaurant.timezone`.
- Assertion call sites derived from source in the focused fail-closed inventing
  proofs: **7** (1 Tokyo deepEqual + 1 padded.trim equal + 5 throws); whole
  supplierSpend suite assert sites: **16**; tests: **7**.

## Supersedes

- Alone-OK **#1584** (`cursor/mise-supplier-spend-timezone-fail-closed-ready`)
- Draft tip **#1002** (`cursor/mise-supplier-spend-timezone-fail-closed`) when
  still open

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused `tests/supplierSpend.test.ts` — **7/7** pass; assertion call sites
  from source in the fail-closed inventing proofs: **7**; whole suite assert
  sites: **16**
- `npm test` — 967 total / 960 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

Suggested: … → **#1748** → **this PR**. Close #1584/#1002 when this merges; do
not also merge those. Prefer this over merging #1584 alone onto main while the
timezone soft-seq tip stack remains open. Leave drafts timezone (#1585 /
#1003) for the next alone-OK soft-seq cut.
