# Localized currency USD inventing fail-closed (2026-12-06)

Ready re-cut of draft **#1000** onto current `origin/main`.

## Defect

`formatLocalizedCurrency` caught Intl failures and reformatted the same value
as USD. Unicode-padded, empty, or otherwise rejected restaurant currency codes
could therefore invent a dollar amount.

Em-space / NBSP padding stays truthy as a string but fails Intl, so the
USD-fallback path invents `$12.50` for a padded `EUR` instead of failing closed.

`formatLocalizedCompactCurrency` inherits the same inventing surface because it
routes through `formatLocalizedCurrency`.

Sibling localized-date timezone strip inventing (#999 / #1582) owns the related
fail-closed pattern for dates only.

## Inventing proof

- valid `EUR` → `€12.50`
- padded `\u2003EUR\u2003` previously fell back to USD → `$12.50` (invented); now `—`
- invalid `NotACurrency` previously fell back to USD → `$12.50` (invented); now `—`
- empty `""` previously fell back to USD → `$12.50` (invented); now `—`

## Change

- Invalid / padded / empty currencies now fail closed to `—` instead of inventing USD
- Do **not** Unicode-trim into a clean ISO currency identity; Intl validates the raw value
- Leave open localized-date timezone strip inventing (#999 / #1582) alone
- Leave remaining timezone tips (#1002–#1009) alone
- Leave restaurant currency COLLATE C shape tip (#436) alone

## Verification

- Focused currency inventing proof assert call sites from source: **4**
  (`formatLocalizedCurrency` padded / invalid / empty + `formatLocalizedCompactCurrency` padded)
- Focused `tests/localization.test.ts`: 5/5 pass
- `npm run typecheck` pass
- `npm run security:static` / `security:backend` pass
- `npm run design:static` pass
- `npm test`: 683 total / 676 pass / 0 fail / 7 cancelled (inherited
  recalculationCycles)

## Ownership

Owns `formatLocalizedCurrency` invalid-currency USD inventing only. Does **not**
own localized-date timezone strip inventing (#999 / #1582) or remaining
timezone tips (#1002–#1009).

Close draft **#1000** when this merges.
