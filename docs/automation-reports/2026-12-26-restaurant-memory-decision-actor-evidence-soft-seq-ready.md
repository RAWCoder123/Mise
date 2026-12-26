# Soft-seq ready cut: restaurant_memories decision-actor evidence

Date: 2026-12-26  
Stacked on tip **#1837** @ `d59ea28b`  
Branch: `cursor/mise-restaurant-memory-decision-actor-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1629** (draft **#1299**)

## Gap

`restaurant_memories.corrected_by` is nullable so account-deletion
anonymization can clear only the deleted operator's auth identity while
preserving the memory's operational history (`ON DELETE SET NULL`). Hosted
`public.update_restaurant_memory` stamps `auth.uid()` into `corrected_by` via
UPDATE for confirmed, corrected, dismissed, forgotten, and disabled
decisions. Direct inserts can still mint those decision statuses with
`corrected_by` null — an unattributable manager decision that Activity / audit
analysis cannot pin to an operator.

## Change

- Domain helper `validateRestaurantMemoryDecisionActorEvidence`
  (`missing_corrected_by`)
- Additive migration renamed
  `20261208090000` → `20261210830000_restaurant_memory_decision_actor_evidence.sql`
  past tip restaurant-memory decision-time evidence `20261210820000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-actor CHECK (preserves account-deletion anonymization UPDATEs
  that clear `corrected_by`; orthogonal to companion corrected_at time tip
  #1837 / #1630)
- Does not rewrite `update_restaurant_memory`
- Null corrected_by reject stamps `corrected_at` for Alone-OK with tip #1837
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `aacfb60b` onto tip **#1837** was clean.

- Tip `tenant_isolation` mentions `restaurant_memories` only in the table
  allowlist (no INSERT fixtures) — soft contested, Alone-OK
- Tip already has companion `restaurant_memories` BEFORE INSERT tip
  (corrected_at #1837) — Alone-OK as orthogonal second trigger on this table
- Tip recipe-version / supplier-item / ingredient-substitution / purchase-order
  / setup-attachment / autonomy / supplier-order / delivery / mise_actions /
  activity / sales_imports / count-session / outreach / recipe confirmation
  evidence tips target other tables — orthogonal
- Decision UPDATEs left alone (INSERT-only tip)
- Account-deletion anonymization UPDATEs left alone (`corrected_by` cleared;
  time tip preserves `corrected_at`)
- Orthogonal to tip stacks through #1837 (restaurant-memory decision-time,
  recipe-version verified_by / verified_at, supplier-item verified_by /
  verified_at, ingredient-substitution verified_by / verified_at,
  purchase-order submitted_at, setup-attachment created_by, autonomy-rule
  updated_by / created_by, supplier-order sent_by / sent_at, supplier delivery
  verified_by, mise_actions / activity / sales_imports / count-session /
  outreach / recipe confirmation evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **27**; pgTAP plan **11**
- focused suite — **4/4** passed
- `npm test` — **1336** total / **1329** pass / **0** fail / **7** cancelled
  (inherited recalculationCycles)
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1629 / #1299** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.

## Suggested merge order

… → **#1837** → **this PR** (close #1629/#1299 when this merges; #1837 already
includes #1836…#1690).
