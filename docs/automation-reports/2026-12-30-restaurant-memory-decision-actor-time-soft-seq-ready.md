# Soft-seq: restaurant memory decision actor⇒time evidence

Date: 2026-12-30 08:00Z  
Branch: `cursor/mise-restaurant-memory-decision-actor-time-soft-seq-ready`  
Stacked on tip: **#1927** @ `22ddd3aa`  
Alone-OK / main tip superseded: **#1369**

## Change

Fail closed when `restaurant_memories` INSERTs stamp `corrected_by` without
`corrected_at`, while leaving null-actor inserts and anonymization UPDATEs
allowed.

- Domain: `missing_corrected_at`
- Additive BEFORE INSERT tip only (intentionally **no** actor-implies-time CHECK)
- Exception: `Restaurant memory correction time is required`
- Migration `20261130010000` → `20261211740000` past tip supplier-order
  sent-by⇒time evidence `20261211730000`
- Cherry-pick of `aabcffac` clean; soft contested: none
- Soft additive with restaurant-memory status tips already on tip
  (`20261210820000` decision time / `20261210830000` decision actor) and
  companion time⇒actor tip **#1917** (`20261211630000`)
- Dual leave-alone soft-nulls converted to tip-coexistence fail expectations in
  both companion pgTAP files

## Tip coexistence

Companion dual tip **#1917** / alone-OK **#1526** / draft **#1373** previously
noted that #1369's leave-alone for time-without-actor INSERT would need
updating when both tips land, and #1917 itself carried a mirrored
actor-without-time leave-alone. With this tip on the stack:

- this tip's pgTAP expects `Restaurant memory decision actor is required` for
  corrected_at-without-corrected_by (companion #1917)
- companion #1917's pgTAP expects `Restaurant memory correction time is
  required` for corrected_by-without-corrected_at (this tip)

Both-null inserts, hosted `update_restaurant_memory` UPDATEs, and
account-deletion anonymization remain allowed. Both pgTAP files remain
`plan(10)` after the coexistence updates; focused TS coverage matches the
coexistence description.

## Verification

- Assertion call sites from source (pgTAP `is|isnt|ok|matches|has_function`): **10**; `plan(10)` matches
- Dedicated `restaurantMemoryDecisionActorTimeEvidence` suite **4/4**
- Related `restaurantMemoryDecision*` pairing evidence **16/16**
- `npm test` **1802** / **1802** pass / 0 fail / 0 cancelled (tip #1927 recorded 1798; +4 dedicated)
- `npm run typecheck`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker unavailable for `npm run supabase:test`; plan=10 committed from assertion call sites

## Merge

Suggested order: … → **#1927** → this PR.  
Supersedes **#1369** — close it when this merges; do not also merge #1369.
