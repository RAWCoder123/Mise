# Soft-seq: MISE-005D pin inventory canonical unit helpers to one locale

Date: 2026-12-30 (cron automation)
Alone-OK / main tip superseded: **#1468**
Stacked on tip: **#1931** @ `557d42f9` (`cursor/mise-005c-rename-supplier-cntrl-soft-seq-ready`)

## Problem

`private.canonical_unit_for_standard_unit` and
`private.canonical_quantity_per_standard_unit` were IMMUTABLE helpers that still
called unpinned `lower(trim(...))`. Those keys decide verified canonical
dimension and conversion factor for inventory storage units and feed the
`inventory_items` BEFORE INSERT/UPDATE trigger. Under a Turkish (or similar)
LC_CTYPE, `lower('I')` becomes U+0131, so ASCII labels such as `KILOGRAM` stop
matching the WHEN arms. A ctype change on restore could also flip verified rows
to draft (or the reverse), rewriting count-time canonical authority.

## Soft-seq

- Cherry-pick of `df4b7493` clean onto tip #1931
- Migration `20261203211000` → `20261211780000` past tip MISE-005C rename
  supplier cntrl locale pin `20261211770000`
- Soft contested: none (tip still has unpinned `lower(trim(...))` from
  `20260726233159` / `20260727210306`; no later tip redefine; no unit-alias tip
  on tip stack)
- Soft additive with tip inventory canonical-unit authority / conversion
  projection
- Does not touch further locale/unit-alias tips beyond this pin
- **Supersedes #1468** — close it when this merges; do not also merge that

## Fix

- Additive migration pins both helpers to `COLLATE "C"` after `btrim`, keeping
  current tip vocabulary unchanged
- TypeScript mirrors in `services/domain/canonicalStandardUnits.ts` (ASCII A-Z
  lower only)
- `operationalMapping.normalizeUnit` stops using `toLocaleLowerCase()`
- pgTAP `canonical_unit_locale.test.sql` plan derived from assertion call sites

## Verification

Recorded after soft-seq remap and focused gates on this branch.
