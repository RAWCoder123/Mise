# Soft-seq: ingredient substitution verified actor⇒time evidence

Date: 2026-12-30 01:00Z  
Branch: `cursor/mise-ingredient-substitution-verified-actor-time-soft-seq-ready`  
Stacked on tip: **#1920** @ `1576b95c`  
Alone-OK / main tip superseded: **#1530** (ready re-cut of **#1380**)

## Change

Fail closed when `ingredient_substitutions` INSERTs stamp `verified_by` without
`verified_at`, while leaving null-actor inserts and anonymization UPDATEs
allowed.

- Domain: `missing_verified_at`
- Additive BEFORE INSERT tip only (intentionally **no** actor-implies-time CHECK)
- Exception reuses #1312 / tip #1831: `Ingredient substitution verification time is required`
- Migration `20261130110000` → `20261211670000` past tip supplier item
  verified time-actor `20261211660000`
- Cherry-pick of `2b20d912` clean; soft contested: none
- Soft additive with ingredient-substitution status tips already on tip
  (`20261210760000` verified_at / `20261210770000` verified_by)
- Companion time⇒actor tip **#1531** / draft **#1381** is not on tip; when both
  land, #1530's "time without actor remains allowed" assertion needs updating
  (or #1531's dual, depending on merge order)

## Verification

- Assertion call sites from source (pgTAP `is|isnt|ok|matches|has_function`): **10**; `plan(10)` matches
- Dedicated `ingredientSubstitutionVerifiedActorTimeEvidence` suite **4/4**
- Related `ingredientSubstitutionVerified*` **12/12**
- `npm test` **1774** / **1774** pass / 0 fail / 0 cancelled (tip #1920 was 1770; +4 dedicated)
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test`; plan=10 committed from assertion call sites

## Merge

Suggested order: … → **#1920** → this PR.  
Supersedes **#1530/#1380** — close those when this merges; do not also merge #1530.
