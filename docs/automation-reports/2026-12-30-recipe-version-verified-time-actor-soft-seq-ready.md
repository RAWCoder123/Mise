# Soft-seq: recipe version verified time⇒actor evidence

Date: 2026-12-30 06:00Z  
Branch: `cursor/mise-recipe-version-verified-time-actor-soft-seq-ready`  
Stacked on tip: **#1925** @ `dd6122a7`  
Alone-OK / main tip superseded: **#1535** (ready re-cut of **#1377**)

## Change

Fail closed when `recipe_versions` INSERTs stamp `verified_at` without
`verified_by`, while leaving null-time inserts and anonymization UPDATEs
allowed.

- Domain: `missing_verified_by`
- Additive BEFORE INSERT tip only (intentionally **no** time-implies-actor CHECK)
- Exception reuses #1310 / tip status evidence: `Recipe version verifier is required`
- Migration `20261130090000` → `20261211720000` past tip recipe-version
  verified actor-time `20261211710000`
- Cherry-pick of `dee3be9e` clean; soft contested: none
- Soft additive with recipe-version status tips already on tip
  (`20261210800000` verified_at / `20261210810000` verified_by) and companion
  actor⇒time tip #1925
- Dual leave-alone soft-nulls converted to tip-coexistence fail expectations in
  both companion pgTAP files

## Verification

- Assertion call sites from source (pgTAP `is|isnt|ok|matches|has_function`): **10**; `plan(10)` matches
- Dedicated `recipeVersionVerifiedTimeActorEvidence` suite **4/4**
- Related `recipeVersionVerified*` **16/16**
- `npm test` **1794** / **1787** pass / 0 fail / 7 cancelled (tip #1925 was 1790; +4 dedicated; cancelled are inherited `recalculationCycles` `cancelledByParent`)
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test`; plan=10 committed from assertion call sites

## Merge

Suggested order: … → **#1925** → this PR.  
Supersedes **#1535/#1377** — close those when this merges; do not also merge #1535.
