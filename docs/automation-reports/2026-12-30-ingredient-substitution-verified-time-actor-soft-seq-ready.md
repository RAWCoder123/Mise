# Soft-seq: ingredient substitution verified time⇒actor evidence

Date: 2026-12-30 02:00Z  
Branch: `cursor/mise-ingredient-substitution-verified-time-actor-soft-seq-ready`  
Stacked on tip: **#1921** @ `e59043dd`  
Alone-OK / main tip superseded: **#1531** (ready re-cut of **#1381**)

## Change

Fail closed when `ingredient_substitutions` INSERTs stamp `verified_at` without
`verified_by`, while leaving null-time inserts and anonymization UPDATEs
allowed.

- Domain: `missing_verified_by`
- Additive BEFORE INSERT tip only (intentionally **no** time-implies-actor CHECK)
- Exception reuses #1309 / tip status evidence: `Ingredient substitution verifier is required`
- Migration `20261130120000` → `20261211680000` past tip ingredient substitution
  verified actor-time `20261211670000`
- Cherry-pick of `b45b6ea1` clean; soft contested: none
- Soft additive with ingredient-substitution status tips already on tip
  (`20261210760000` verified_at / `20261210770000` verified_by) and companion
  actor⇒time tip #1921
- Dual leave-alone soft-nulls converted to tip-coexistence fail expectations in
  both companion pgTAP files

## Verification

- Assertion call sites from source (pgTAP `is|isnt|ok|matches|has_function`): **10**; `plan(10)` matches
- Dedicated `ingredientSubstitutionVerifiedTimeActorEvidence` suite **4/4**
- Related `ingredientSubstitutionVerified*` **16/16**
- `npm test` **1778** / **1778** pass / 0 fail / 0 cancelled (tip #1921 was 1774; +4 dedicated)
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test`; plan=10 committed from assertion call sites

## Merge

Suggested order: … → **#1921** → this PR.  
Supersedes **#1531/#1381** — close those when this merges; do not also merge #1531.
