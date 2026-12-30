# Soft-seq: supplier item verified actor⇒time evidence

Date: 2026-12-29 23:00Z  
Branch: `cursor/mise-supplier-item-verified-actor-time-soft-seq-ready`  
Stacked on tip: **#1918** @ `a246a737`  
Alone-OK / main tip superseded: **#1528** (ready re-cut of **#1378**)

## Change

Fail closed when `supplier_items` INSERTs stamp `verified_by` without
`verified_at`, while leaving null-actor inserts and anonymization UPDATEs
allowed.

- Domain: `missing_verified_at`
- Additive BEFORE INSERT tip only (intentionally **no** actor-implies-time CHECK)
- Exception reuses #1314 / tip #1833: `Supplier item verification time is required`
- Migration `20261130090000` → `20261211650000` past tip supplier order
  sent-at actor `20261211640000`
- Cherry-pick of `f9458299` clean; soft contested: none
- Soft additive with supplier-item status tips already on tip
  (`20261210780000` verified_at / `20261210790000` verified_by)
- Companion time⇒actor tip **#1529** / draft **#1379** is not on tip; when both
  land, #1528's "time without actor remains allowed" assertion needs updating
  (or #1529's dual, depending on merge order)

## Verification

- Assertion call sites from source (pgTAP `is|isnt|ok|matches|has_function`): **10**; `plan(10)` matches
- Dedicated `supplierItemVerifiedActorTimeEvidence` suite **4/4**
- Related `supplierItemVerified*` **12/12**
- `npm test` **1766** / **1766** pass / 0 fail / 0 cancelled (tip #1918 was 1762; +4 dedicated)
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test`; plan=10 committed from assertion call sites

## Merge

Suggested order: … → **#1918** → this PR.  
Supersedes **#1528/#1378** — close those when this merges; do not also merge #1528.
