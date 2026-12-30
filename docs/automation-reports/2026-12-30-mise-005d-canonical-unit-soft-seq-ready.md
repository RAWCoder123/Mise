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

- Assertion call sites from source (`is`): **10**; `plan(10)` matches
- Dedicated `canonicalStandardUnitsLocale` suite **6/6**
- `npm test` **1827** / **1827** pass / 0 fail / 0 cancelled (tip #1931 was 1821; +6 dedicated)
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test`; plan=10 committed from assertion call sites

## Suggested merge order

… → **#1931** → this PR (close #1468 when it merges; do not also merge that; this already includes #1931…#1690).

Next alone-OK invent after scout: remaining open alone-OK evidence tips in
#1456–#1522 / pilot-readiness #1457–#1466; avoid contested receive #670/#1108–#1109
and leave alone approval pairing #1365/#1366; do not re-cut tip stack through this
PR / #1931 / #1930 / #1929 or tip-already-present evidence.
