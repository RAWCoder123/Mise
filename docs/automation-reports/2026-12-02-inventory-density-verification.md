# Inventory density verification (2026-12-02)

## Verdict

Managers can verify grams-per-milliliter density on mass/volume inventory items.
Recipe mappings that mix mass and volume can then convert into inventory storage
units instead of staying fail-closed forever.

## Why

`convertCanonicalDimension` already required verified `ItemDensity`, but nothing
persisted density, exposed a manager RPC, or unlocked prediction/signal usage.
Same-dimension conversion (#1431) remains separate and intentionally untouched.

## Changes

- Additive migration: density columns, verified constraint, unit-change clear,
  guarded `verify_inventory_item_density` RPC, audit action
- Domain helpers + density-aware compatibility/conversion for g↔ml only
- Application/demo/hosted repository wiring
- Inventory detail manager form with EN / ES / zh-Hans copy
- Prediction and operational-signal usage convert through verified density

## Paths

- `supabase/migrations/20261202160000_inventory_item_density_verification.sql`
- `supabase/tests/database/inventory_item_density.test.sql`
- `services/domain/inventoryDensity.ts`
- `services/domain/inventoryUnits.ts`
- `services/domain/miseDomain.ts`
- `services/domain/operationalSignals.ts`
- `services/application/inventory.ts`
- `services/repositories/*`
- `app/inventory/[id].tsx`
- `i18n/catalog.ts`
- `tests/inventoryDensity*.test.ts`

## Verification

- `npm run typecheck`
- focused density unit/UI/migration pins
- `npm test`
- `npm run security:backend` when available

## Do not redo

- Same-dimension oz↔lb conversion (#1431)
- Canonical-unit verification UI (#187)
- Inventing density without manager confirmation
