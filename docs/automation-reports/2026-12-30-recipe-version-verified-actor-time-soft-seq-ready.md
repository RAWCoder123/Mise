# Soft-seq: recipe version verified actor⇒time evidence

Date: 2026-12-30 05:00Z  
Branch: `cursor/mise-recipe-version-verified-actor-time-soft-seq-ready`  
Stacked on tip: **#1924** @ `2a1d68e7`  
Alone-OK / main tip superseded: **#1534** (ready re-cut of **#1376**)

## Change

Fail closed when `recipe_versions` INSERTs stamp `verified_by` without
`verified_at`, while leaving null-actor inserts and anonymization UPDATEs
allowed.

- Domain: `missing_verified_at`
- Additive BEFORE INSERT tip only (intentionally **no** actor-implies-time CHECK)
- Exception reuses #1311 / tip status evidence: `Recipe version verification time is required`
- Migration `20261130080000` → `20261211710000` past tip count-session
  workflow time-actor `20261211700000`
- Cherry-pick of `6692db21` clean; soft contested: none
- Soft additive with recipe-version status tips already on tip
  (`20261210800000` verified_at / `20261210810000` verified_by)
- Companion time⇒actor tip **#1535** / draft **#1377** is not on tip; when both
  land, #1534's "time without actor remains allowed" assertion needs updating
  (or #1535's dual, depending on merge order)

## Verification

- Assertion call sites from source (pgTAP `is|isnt|ok|matches|has_function`): **10**; `plan(10)` matches
- Dedicated `recipeVersionVerifiedActorTimeEvidence` suite **4/4**
- Related `recipeVersionVerified*` **12/12**
- `npm test` **1790** / **1790** pass / 0 fail / 0 cancelled (tip #1924 was 1786; +4 dedicated)
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test`; plan=10 committed from assertion call sites

## Merge

Suggested order: … → **#1924** → this PR.  
Supersedes **#1534/#1376** — close those when this merges; do not also merge #1534.
