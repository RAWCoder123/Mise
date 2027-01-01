# Soft-seq: Inventory usage ledger (2026-12-31)

## Summary
Soft-seq ready-cut of draft **#365** onto tip **#1965** (`0628a700`).
Managers can append positive `usage` ledger events from More → Record usage for known non-waste consumption (prep, staff meal, tasting, training, other) with a required note.

## Tip adaptations
- Stamp tip `OPERATOR_USAGE_SOURCE` (`operator_usage`) instead of a bare string.
- On-hand floor preflight via tip `checkDecreasingInventoryFitsOnHand` with canonical usage quantity + verified conversion.
- Use tip recent `effectiveAt` lookback rules in invent tests.
- Keep tip soft-refresh / draft-preserve / MISE-004B / membershipless / Terms/Privacy/Support / hosted password reset / inventory item create / waste floor / receipt ceiling / waste recovery / inventory adjustment.

## Scope
- Domain reason codes + `requireInventoryUsage` / `queueInventoryUsage`
- Fail-closed More hub screen with restaurant-switch guards
- EN/ES/zh-Hans copy, route smoke, tenant/hub safety pins
- Does not edit contested tip `app/inventory/[id].tsx`
- No migration (existing ledger contract already allows usage)

## Verification
- `npm run typecheck`
- invent pins assert call sites from source
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`

## Supersedes
Draft **#365**. Do not also merge #365.
