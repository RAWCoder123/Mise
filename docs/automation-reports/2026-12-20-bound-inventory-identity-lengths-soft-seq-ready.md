# Soft-seq ready: bound inventory identity lengths (2026-12-20)

## Summary

Soft-seq ready-cut of alone-OK **#1614** (Bound inventory ledger identity field
lengths; draft **#375**) onto tip **#1759**
(`cursor/mise-inventory-correction-supersede-target-evidence-soft-seq-ready` @
`82b06aae`).

Ready branch HEAD is the tip of
`cursor/mise-bound-inventory-identity-lengths-soft-seq-ready`.

## Change

- Domain: `acceptInventoryEvent` rejects `source_too_long`,
  `client_event_id_too_long`, and `idempotency_key_too_long` via shared
  `securityLimits` constants (after missing_source; before tip receipt allowlist)
- Transport maps matching `22023` messages ahead of tip clock / waste / magnitude
  / scale / generic quantity matchers
- Additive migration `20261126200000_bound_inventory_event_identity_lengths.sql`
  (BEFORE INSERT; does not redeclare `record_inventory_event`)
- Dedicated pgTAP plan **8** derived from source assertion call sites
- Soft-seq recon: max-length source proven on `usage` (tip receipt allowlist);
  operator_receipt accepts/rejects carry matching `metadata.supplier_id`

## Soft-seq recon

Cherry-picked `995fea70` onto tip #1759. Conflicts resolved by keeping tip
lookback / zero / future / waste / session / noop-stockout / magnitude / scale /
receipt-source / correction-supersede guards and inserting identity length
bounds beside them:

- `securityLimits.ts` — keep tip magnitude + scale + lookback; add identity maxes
- `inventoryLedger.ts` — import tip + identity constants; keep tip waste /
  receipt / session / clock guards; add length checks after missing_source
- `inventoryEventTransport.ts` — keep tip matcher order; add identity arms after
  canonical unit and before count/session clock arms
- Preserve tip inventoryLedger / transport / magnitude / scale tests; append
  identity coverage
- Rename migration from `20260903180000` → `20261126200000` after tip
  `20261126190000` correction supersede evidence

## Supersedes

- Alone-OK ready **#1614** (`cursor/mise-bound-inventory-identity-lengths-ready`)
- Draft **#375** (`cursor/mise-inventory-event-identity-length-parity`)

Do not also merge those once this soft-seq PR merges.

## Verification

- `npm run typecheck` — passed
- Focused: inventoryLedger / transport / identityLengthsMigration — **24/24**
- pgTAP assertion call sites counted from source: **8** (matches `select plan(8)`)
- `npm test` — 1002 total / 995 pass / 0 fail / 7 cancelled (inherited)
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed
