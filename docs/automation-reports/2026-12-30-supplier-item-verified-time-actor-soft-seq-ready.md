# Soft-seq: supplier item verified time⇒actor evidence

Date: 2026-12-30 00:00Z  
Branch: `cursor/mise-supplier-item-verified-time-actor-soft-seq-ready`  
Stacked on tip: **#1919** @ `1698df0b`  
Alone-OK / main tip superseded: **#1529** (ready re-cut of **#1379**)

## Change

Fail closed when `supplier_items` INSERTs stamp `verified_at` without
`verified_by`, while leaving null-time inserts and anonymization UPDATEs
allowed.

- Domain: `missing_verified_by`
- Additive BEFORE INSERT tip only (intentionally **no** time-implies-actor CHECK)
- Exception reuses #1313 / tip #1834: `Supplier item verifier is required`
- Migration `20261130100000` → `20261211660000` past tip supplier item
  verified actor-time `20261211650000`
- Cherry-pick of `02d908ce` clean; soft contested: none
- Soft additive with supplier-item status tips already on tip
  (`20261210780000` verified_at / `20261210790000` verified_by) and companion
  actor⇒time tip **#1919** (`20261211650000`)

## Tip coexistence

Companion dual tip **#1919** / alone-OK **#1528** previously left
time-without-actor INSERT as a leave-alone. With this tip on the stack that
leave-alone is no longer true, so tip **#1919** pgTAP now expects
`Supplier item verifier is required` for that soft-null (tip-coexistence
update). Symmetrically, this tip’s alone-OK leave-alone for actor-without-time
now expects tip **#1919**’s `Supplier item verification time is required`.
Both-null inserts and anonymization UPDATEs remain allowed. Both companion
pgTAP files remain `plan(10)` after coexistence updates; focused TS coverage
matches the coexistence descriptions.

## Verification

- Assertion call sites from source (pgTAP `is|isnt|ok|matches|has_function`): **10**; `plan(10)` matches
- Dedicated `supplierItemVerifiedTimeActorEvidence` suite **4/4**
- Related `supplierItemVerified*` **16/16** (includes companion actor⇒time + status tips)
- `npm test` **1770** / **1770** pass / 0 fail / 0 cancelled (tip #1919 was 1766; +4 dedicated)
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test`; plan=10 committed from assertion call sites

## Merge

Suggested order: … → **#1919** → this PR.  
Supersedes **#1529/#1379** — close those when this merges; do not also merge #1529.
