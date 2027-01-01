# MISE-005D: pin canonical unit helpers to one locale

Date: 2026-12-03 (cron automation)
Baseline: `origin/main` @ `78da7376`

## Problem

`private.canonical_unit_for_standard_unit` and
`private.canonical_quantity_per_standard_unit` were IMMUTABLE helpers that still
called unpinned `lower(trim(...))`. Those keys decide verified canonical
dimension and conversion factor for inventory storage units and feed the
inventory_items BEFORE INSERT/UPDATE trigger. Under a Turkish (or similar)
LC_CTYPE, `lower('I')` becomes U+0131, so ASCII labels such as `KILOGRAM` stop
matching the WHEN arms. A ctype change on restore could also flip verified
rows to draft (or the reverse), rewriting count-time canonical authority.

## Fix

- Additive migration `20261203211000_mise_005d_canonical_unit_locale_pin.sql`
  replaces both helpers with `pg_catalog.lower(... collate "C") collate "C"`
  after `btrim`, keeping the current main vocabulary unchanged.
- TypeScript mirrors in `services/domain/canonicalStandardUnits.ts` (ASCII A-Z
  lower only).
- `operationalMapping.normalizeUnit` stops using `toLocaleLowerCase()`.
- pgTAP `canonical_unit_locale.test.sql` plan=10 from assertion call sites.
- Focused node tests in `tests/canonicalStandardUnitsLocale.test.ts`.

## Alone-OK

Orthogonal to open unit-alias tips (#1431–#1454), supplier locale pins
(#1455/#1467/#1458), readiness gates (#1456–#1466), and padded-identity tips
(#1382–#1428). Later unit-alias tips that introduce
`normalize_standard_unit_key` must retain the C-locale pin inside that helper.

## Verification

- `npm run typecheck`
- focused `tests/canonicalStandardUnitsLocale.test.ts`
- `npm test` (expect inherited withTimeout cancels)
- `npm run security:static` + `npm run security:backend`
- `npm run supabase:test` when Docker/pgTAP available (plan=10)
