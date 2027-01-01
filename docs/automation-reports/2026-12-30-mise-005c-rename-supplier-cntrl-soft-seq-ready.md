# Soft-seq ready cut: MISE-005C rename_supplier cntrl locale pin

Date: 2026-12-30 11:00Z  
Alone-OK / main tip superseded: **#1458**  
Soft-seq ready PR branch: `cursor/mise-005c-rename-supplier-cntrl-soft-seq-ready`  
Stacked on tip **#1930** @ `92ff05d8` (`cursor/mise-005b-supplier-name-locale-soft-seq-ready`)

## Gap

MISE-005B pins supplier discovery normalize, `create_supplier` admission, and
the `suppliers` CHECK to `COLLATE "C"`. `public.rename_supplier` still evaluated
`[[:cntrl:]]` under the database `LC_CTYPE`. After dump/restore onto a different
locale, rename admission could disagree with the storage CHECK and with create
admission.

## Change

- Additive migration `20261203152000` → `20261211770000` past tip MISE-005B
  supplier-name locale pin `20261211760000`
- Recreates `rename_supplier` with
  `(coalesce(p_display_name, '') collate "C") ~ '[[:cntrl:]]'`
- Privileges, lock order, presentation updates, and audit behavior unchanged
- pgTAP `rename_supplier_cntrl_locale.test.sql` plan=8 from assertion call sites
- Static `tests/renameSupplierCntrlLocale.test.ts`

## Soft-seq recon

- Soft contested: none. Cherry-pick of `793f3d9a` onto tip #1930 was clean;
  only the migration timestamp and report were renumbered for tip ordering.
- Soft additive with tip durable supplier identity (MISE-003C) and tip
  MISE-005B supplier discovery / create_supplier / CHECK locale pins.
- Does not touch MISE-005D canonical unit helpers (#1468).
- Did not touch contested receive #670 / #1108–#1109 or approval pairing
  #1365/#1366.

## Verification

- Assertion call sites from source (pgTAP `is|ok|throws_ok|lives_ok`): **8**;
  `plan(8)` matches
- Dedicated `renameSupplierCntrlLocale` — **2/2**
- `npm test` — **1821** total / **1821** pass / **0** fail / **0** cancelled
  (tip #1930 recorded 1819; +2 dedicated)
- `npm run typecheck` — passed
- `npm run security:static` / `security:backend` / `design:static` — passed
- `npm run supabase:test` — Docker unavailable; plan=8 committed from assertion
  call sites

## Suggested merge order

… → **#1930** → this PR (close **#1458** when this merges; do not also merge
that; this already includes #1930…#1690).
Next locale-risk soft-seq candidate still open: MISE-005D canonical unit
helpers (#1468).
