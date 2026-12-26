# Soft-seq ready: Localized currency fail-closed (2026-12-19)

## Intent

Soft-seq alone-OK **#1583** (Fail closed localized currency on invalid
restaurant codes; draft tip **#1000**) onto tip **#1747**
(`cursor/mise-localized-date-timezone-fail-closed-soft-seq-ready`).

## Defect

`formatLocalizedCurrency` caught Intl failures and reformatted the same value
as USD. Unicode-padded, empty, or otherwise rejected restaurant currency codes
could therefore invent a dollar amount.

`formatLocalizedCompactCurrency` inherits the same inventing surface because it
routes through `formatLocalizedCurrency`.

Sibling localized-date timezone strip inventing (#1747 / #1582) owns the related
fail-closed pattern for dates only and does not cover this currency USD
fallback.

## Inventing proof

- valid `EUR` → `€12.50`
- padded `\u2003EUR\u2003` previously fell back to USD → `$12.50` (invented);
  now **—**
- invalid `NotACurrency` previously fell back to USD → `$12.50` (invented);
  now **—**
- empty `""` previously fell back to USD → `$12.50` (invented); now **—**

## Recon

- Cherry-picked alone-OK commit `a8fe8552` onto tip #1747 `@ c55f2a20`.
- Tip still fell back to USD inside `formatLocalizedCurrency` on Intl rejection;
  localized-date fail-closed does not cover currency formatting.
- Clean apply: `i18n/formatters.ts`, `tests/localization.test.ts`, and the
  alone inventing report. No conflict markers; no migrations.
- Assertion call sites derived from source in the focused fail-closed inventing
  proofs: **4** (`formatLocalizedCurrency` padded / invalid / empty +
  `formatLocalizedCompactCurrency` padded); whole localization suite assert
  sites: **43**; tests: **6**.

## Supersedes

- Alone-OK **#1583** (`cursor/mise-localized-currency-fail-closed-ready`)
- Draft tip **#1000** (`cursor/mise-localized-currency-fail-closed`) when
  still open

Do not also merge those; close them when this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused localization suite — **6/6** pass; assertion call sites from
  source in the fail-closed inventing proofs: **4**; whole suite assert sites:
  **43**
- `npm test` — 966 total / 959 pass / 0 fail / 7 cancelled (inherited
  withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Merge order

Suggested: … → **#1747** → **this PR**. Close #1583/#1000 when this merges; do
not also merge those. Prefer this over merging #1583 alone onto main while the
timezone soft-seq tip stack remains open. Leave supplier-spend (#1584) and
drafts (#1585) timezone tips for later alone-OK cuts.
