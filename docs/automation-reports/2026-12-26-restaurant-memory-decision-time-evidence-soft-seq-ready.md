# Soft-seq ready cut: restaurant_memories decision-time evidence

Date: 2026-12-26  
Stacked on tip **#1836** @ `deed912a`  
Branch: `cursor/mise-restaurant-memory-decision-time-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1630** (draft **#1308**)

## Gap

`restaurant_memories.corrected_at` is nullable because pre-decision `active`
learned-pattern inserts legitimately leave it null. Hosted
`public.update_restaurant_memory` stamps `corrected_at = now()` via UPDATE for
confirmed, corrected, dismissed, forgotten, and disabled decisions. Direct
inserts can still mint those decision statuses with `corrected_at` null — a
manager decision that Activity / audit analysis cannot place in time.

## Change

- Domain helper `validateRestaurantMemoryDecisionTimeEvidence`
  (`missing_corrected_at`)
- Additive migration renamed
  `20261208100000` → `20261210820000_restaurant_memory_decision_time_evidence.sql`
  past tip recipe-version verified_by evidence `20261210810000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-timestamp CHECK (preserves active inserts, decision UPDATEs,
  and account-deletion anonymization that clears only `corrected_by` while
  preserving `corrected_at`; orthogonal to companion corrected_by actor tip
  #1629)
- Does not rewrite `update_restaurant_memory`
- Null corrected_at reject stamps `corrected_by` for Alone-OK with future
  companion #1629
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `1ef20e5a` onto tip **#1836** was clean.

- Tip `tenant_isolation` mentions `restaurant_memories` only in the table
  allowlist (no INSERT fixtures) — soft contested, Alone-OK
- Tip has no competing `restaurant_memories` BEFORE INSERT tip — Alone-OK as
  first tip on this table
- Tip recipe-version / supplier-item / ingredient-substitution / purchase-order
  / setup-attachment / autonomy / supplier-order / delivery / mise_actions /
  activity / sales_imports / count-session / outreach / recipe confirmation
  evidence tips target other tables — orthogonal
- Decision UPDATEs left alone (INSERT-only tip)
- Account-deletion anonymization UPDATEs left alone (`corrected_by` cleared;
  this tip preserves `corrected_at`)
- Orthogonal to tip stacks through #1836 (recipe-version verified_by /
  verified_at, supplier-item verified_by / verified_at, ingredient-substitution
  verified_by / verified_at, purchase-order submitted_at, setup-attachment
  created_by, autonomy-rule updated_by / created_by, supplier-order sent_by /
  sent_at, supplier delivery verified_by, mise_actions / activity /
  sales_imports / count-session / outreach / recipe confirmation evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **29**; pgTAP plan **10**
- focused suite — **4/4** passed
- `npm test` — **1332** total / **1332** pass / **0** fail / **0** cancelled
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1630 / #1308** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.

## Suggested merge order

… → **#1836** → **this PR** (close #1630/#1308 when this merges; #1836 already
includes #1835…#1690).
