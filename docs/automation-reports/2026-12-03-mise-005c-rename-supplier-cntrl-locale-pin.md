# MISE-005C: pin rename_supplier cntrl admission to COLLATE "C"

Date: 2026-12-03  
Baseline: `origin/main` `78da7376`

## Gap

MISE-005B (#1455) pins supplier discovery normalize, `create_supplier` admission, and the `suppliers` CHECK to COLLATE "C". `public.rename_supplier` still evaluated `[[:cntrl:]]` under the database LC_CTYPE. After dump/restore onto a different locale, rename admission could disagree with the storage CHECK and with create admission.

## Fix

Additive migration `20261203152000_mise_005c_rename_supplier_cntrl_locale_pin.sql` recreates `rename_supplier` with:

```sql
(coalesce(p_display_name, '') collate "C") ~ '[[:cntrl:]]'
```

Privileges, lock order, presentation updates, and audit behavior are unchanged.

## Evidence

- Static: `tests/renameSupplierCntrlLocale.test.ts`
- pgTAP: `supabase/tests/database/rename_supplier_cntrl_locale.test.sql` (plan 8, source-counted)
- Demo TypeScript already rejects ASCII controls via `CONTROL_CHARACTER_PATTERN`

## Alone-OK

Does not rewrite normalize helpers or `create_supplier` (owned by #1455). Does not touch unit-alias, readiness-gate, POS planning, or dependency-audit stacks.
