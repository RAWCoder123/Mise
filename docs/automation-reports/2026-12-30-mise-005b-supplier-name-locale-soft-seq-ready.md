# Soft-seq ready cut: MISE-005B supplier discovery name locale pin

Date: 2026-12-30 10:00Z  
Alone-OK / main tip superseded: **#1467** (ready re-cut of draft **#1455**)  
Soft-seq ready PR branch: `cursor/mise-005b-supplier-name-locale-soft-seq-ready`  
Stacked on tip **#1929** @ `4d7c74cc` (`cursor/mise-stockout-reason-evidence-soft-seq-ready`)

## Gap

MISE-005A pinned `normalize_purchase_item_key` to `COLLATE "C"` so dump/restore
cannot abort when LC_CTYPE moves. Supplier discovery helpers
`private.normalize_supplier_display_name` / `normalize_supplier_name` still used
unpinned `lower()` and `[[:space:]]` / `[[:cntrl:]]` under database ctype. A
glibc/ICU change that moved recomputed `normalized_name` would fail the
`suppliers` CHECK/UNIQUE on restore and strand the durable supplier catalog.

## Change

- Domain TypeScript contract in `services/domain/supplierIdentity.ts` sharing
  the MISE-005A Latin accent fold; demo helpers call the same contract
- Pins both SQL helpers to `COLLATE "C"` after NBSP→space and Latin accent fold
- Display names keep accents; discovery keys fold to plain ASCII
  (`Café` → `cafe`)
- Fail-closed migration aborts when accent folding would collide existing
  same-restaurant suppliers; backfills before restoring the CHECK
- Pins `create_supplier` admission `[[:cntrl:]]` check to `COLLATE "C"`
- Migration `20261203141000` → `20261211760000` past tip stockout reason
  evidence `20261211750000`
- pgTAP plan=12 from assertion call sites (`is` + `throws_ok`)

## Soft-seq recon

- Soft contested: none. Cherry-pick of `2f553146` onto tip #1929 was clean;
  tip `demoSupplierIdentity.ts` auto-merged onto the locale-pinned contract.
- Soft additive with tip durable supplier identity (MISE-003C), purchase-line
  accent fold (MISE-005A on tip via main), and tip supplier padded unique-key /
  SKU evidence. Does not touch rename_supplier cntrl (#1458 / MISE-005C) or
  canonical unit helpers (#1468 / MISE-005D).
- Did not touch contested receive #670 / #1108–#1109 or approval pairing
  #1365/#1366.

## Verification

- Assertion call sites from source (pgTAP `is|isnt|ok|throws_ok|matches|has_function`): **12**;
  `plan(12)` matches
- Dedicated `supplierIdentityLocale` — **5/5**
- `npm test` — **1819** total / **1819** pass / **0** fail / **0** cancelled
  (tip #1929 recorded 1814; +5 dedicated)
- `npm run typecheck` — passed
- `npm run security:static` / `security:backend` / `design:static` — passed
- `npm run supabase:test` — Docker unavailable; plan=12 committed from assertion
  call sites

## Suggested merge order

… → **#1929** → this PR (close **#1467** / draft **#1455** when this merges; do
not also merge those; this already includes #1929…#1690).
Next locale-risk soft-seq candidates still open: MISE-005C rename cntrl
(#1458), MISE-005D canonical unit helpers (#1468).
