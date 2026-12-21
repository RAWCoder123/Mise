# Soft-seq ready: security-static owned-tables parity (2026-12-20)

## Summary

Soft-seq ready-cut of alone-OK **#1605** (Align security-static restaurant-owned
tables with backend gate; draft **#1122**) onto tip **#1760**
(`cursor/mise-bound-inventory-identity-lengths-soft-seq-ready` @ `de7ede65`).

Ready branch HEAD is the tip of
`cursor/mise-security-static-owned-tables-parity-soft-seq-ready`.

## Problem

`scripts/security-backend.mjs` already treated ledger, recipe identity, count
session, storage, and purchase-line link tables as restaurant-owned.
`scripts/security-static.mjs` lagged with a shorter `restaurantOwnedTables` set
(plus only tip storage tables), so client repository destructive-query scoping
checks skipped those tables.

## Change

- Align `security-static.mjs` `restaurantOwnedTables` with tip
  `security-backend.mjs` exactly (**44** tables)
- Fail closed in `tests/security.test.ts` when the two sets drift
- Soft-seq recon keeps tip `storage_locations`,
  `inventory_location_balances`, `purchase_line_item_links`,
  `purchase_line_credit_attachments`, and `purchase_line_item_key_aliases`

## Soft-seq recon

#1605 targeted main's 39-table backend inventory. Tip backend already added
storage + purchase-line link/alias tables. Soft-seq replaces the static set with
the full tip backend inventory rather than cherry-picking the main-era 39-table
list (which would fail the new parity test against tip).

## Supersedes

- Alone-OK ready **#1605** (`cursor/mise-security-static-owned-tables-parity-ready`)
- Draft **#1122**

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1760** → **this PR**.

## Verification

- `npm run typecheck` — passed
- Focused: `tests/security.test.ts` — **41/41** (parity test ok)
- Parity assertion call sites counted from source: **5**
  (`purchase_lines`, `inventory_events`, `inventory_count_sessions`,
  `purchase_line_item_key_aliases`, exact set equality)
- `npm test` — 1003 total / 996 pass / 0 fail / 7 cancelled
- `npm run security:static` — passed
- `npm run security:backend` — passed
- `npm run design:static` — passed

## Out of scope

- Adding `purchase_decision_events` / `suppliers` (not yet in the backend owned set)
- Contested receive stacks (#670 / #1108–#1109)
- Re-inventing tip stack through #1760
