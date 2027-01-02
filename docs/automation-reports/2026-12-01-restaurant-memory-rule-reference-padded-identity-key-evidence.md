# Restaurant memory rule_reference padded identity key evidence

Date: 2026-12-04  
Baseline: `origin/main` @ `78da7376`  
Ready re-cut of draft **#1413** (`d5a4c38a`)  
PR tip: Fail closed blank or padded restaurant memory rule_reference identity keys

## Gap

`public.restaurant_memories.rule_reference` is nullable text with no shape CHECK
on current main. Leading / trailing whitespace and whitespace-only values are
accepted. The column is reserved single-line system correlation text linking a
restaurant memory to an autonomy rule (or equivalent rule identity). Trusted
direct inserts/updates, fixtures, and future writers can still stamp padding and
invent a durable memory-to-rule correlation identity that no longer exact-equals
sibling `restaurant_autonomy_rules` / operating-plan rule references used for
replay.

Open tip #607 adds `length(trim) 1..240` + cntrl COLLATE "C", which still
accepts padded non-empty values.

## Fix

- Domain: `invalid_rule_reference_shape` via
  `validateRestaurantMemoryRuleReferenceEvidence` /
  `assertRestaurantMemoryRuleReference`
- Additive BEFORE INSERT OR UPDATE tip + NOT VALID CHECK requiring
  `rule_reference is null or rule_reference = btrim(rule_reference)`
- pgTAP plan=11 from assertion call sites
- Does not rewrite memory writers or correction RPCs

## Alone-OK

Orthogonal to #1382–#1412 (including restaurant_memories.dedupe_key #1390). Soft
additive with rule_reference cntrl locale pin #607.

## Verification

- `npm run typecheck` — passed
- focused suite 4/4 (`restaurantMemoryRuleReferencePaddedIdentityKeyEvidence`)
- `npm test` — 687 / 680 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` + `security:backend` + `design:static` — passed
- Docker unavailable for `supabase:test`; pgTAP plan=11 derived from assertion call sites
