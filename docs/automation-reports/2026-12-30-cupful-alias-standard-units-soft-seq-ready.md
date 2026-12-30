# Soft-seq: Admit cupful aliases as verified cup ml standards with C-locale pin

Date: 2026-12-30 (cron automation)
Alone-OK / main tip superseded: **#1472** (ready invent from draft **#1454**)
Stacked on tip: **#1932** @ `05a186cd` (`cursor/mise-005d-canonical-unit-soft-seq-ready`)

## Problem

Cambridge Dictionary defines *cupful* as the amount a cup holds; Oxford
records the plural *cupfuls* and the older *cupsful*. Those amount-word
spellings stayed draft/unknown after culinary cup tips, so
receive/count/waste/recipe depletion failed closed when recipes or invoices
used cupful forms even though they share the fixed US cup → ml factor
(236.5882365).

## Soft-seq

- Cherry-pick of `7362be2a` (draft #1454) and `9a6e4cf4` (ready invent #1472)
  clean onto tip #1932
- Migration `20261203140000` → `20261211790000` past tip MISE-005D canonical
  unit locale pin `20261211780000`
- Soft contested: tip already has `asciiLowerCLocale` /
  `normalizeUnit` from MISE-005D in `operationalMapping.ts`, so the ready
  invent's operationalMapping locale delta was a no-op against tip; cupful
  `DIRECT_UNITS` arms from the draft remain. Tip `inventoryUnits.ts` still
  used unpinned `toLowerCase` without period strip or cupful aliases — draft
  + ready invent applied cleanly there.
- Soft additive with tip MISE-005D canonical-unit locale pin and inventory
  canonical-unit authority: introduces / refreshes
  `private.normalize_standard_unit_key`, routes both canonical helpers through
  it with COLLATE "C", expands verified vocabulary with cupful / cupfuls /
  cupsful (and retained culinary/British/count alias vocabulary from the
  alone-OK cut), without wiping the tip locale pin
- Does not re-cut MISE-005D (#1468/#1932) or earlier tip stack evidence
- **Supersedes #1472 / #1454** — close them when this merges; do not also merge
  those

## Fix

- Additive migration admits cupful / cupfuls / cupsful → ml @ 236.5882365
- `normalize_standard_unit_key` strips periods and collapses whitespace under
  COLLATE "C"
- TypeScript: `inventoryUnits` collapses cupful forms onto cup identity with
  ASCII A-Z locale pin; `operationalMapping` admits the same cupful factors
- Draft-only inventory_items backfill remains fail-closed for pack/unknown

## Verification

- Assertion call sites from source (`assert.(equal|deepEqual|match|doesNotMatch|ok|…)`): **56**
- Dedicated `cupfulAliasStandardUnitsMigration` suite: pending run
- `npm test` / typecheck / security / design: pending run

## Suggested merge order

… → **#1932** → this PR (close #1472/#1454 when it merges; do not also merge
those; this already includes #1932…#1690).
