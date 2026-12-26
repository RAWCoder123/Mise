# Soft-seq ready cut: inventory_count_sessions started_by evidence

Date: 2026-12-26  
Stacked on tip **#1839** @ `e89e3393`  
Branch: `cursor/mise-count-session-started-by-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1627** (draft **#1295**)

## Gap

`inventory_count_sessions.started_by` is nullable so account-deletion
anonymization can clear only the deleted operator's auth identity while
preserving the session's operational history (`ON DELETE SET NULL`). Hosted
`private.service_begin_inventory_count_session` stamps `p_actor_user_id` into
`started_by`. Direct inserts can still mint a count session with
`started_by = null` — an unattributable physical-count workflow that Activity /
audit analysis cannot pin to an operator.

## Change

- Domain helper `validateInventoryCountSessionStartedByEvidence`
  (`missing_started_by`)
- Additive migration renamed
  `20261208070000` → `20261210850000_inventory_count_session_started_by_evidence.sql`
  past tip count-session workflow-actor evidence `20261210840000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL CHECK (preserves
  account-deletion anonymization UPDATEs that clear `started_by`; orthogonal to
  tip approved-submit tips #1816/#1817 and workflow-actor tip #1839)
- Does not rewrite begin / submit / approve / cancel writers
- Does not require `submitted_by` / `approved_by` / `cancelled_by` at INSERT
- Cancelled fixtures stamp `cancelled_by` / `cancelled_at` for Alone-OK with
  tip #1839
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `9243f83c` onto tip **#1839** was clean.

- Tip `tenant_isolation` mentions `inventory_count_sessions` only in the table
  allowlist (no INSERT fixtures) — soft contested, Alone-OK
- Tip already has companion `inventory_count_sessions` BEFORE INSERT tips
  (approved submitter #1816 / submit-time #1817 / workflow-actor #1839) —
  Alone-OK as orthogonal fourth trigger on this table
- Tip restaurant-memory / recipe-version / supplier-item /
  ingredient-substitution / purchase-order / setup-attachment / autonomy /
  supplier-order / delivery / mise_actions / activity / sales_imports /
  outreach / recipe confirmation evidence tips target other tables — orthogonal
- Workflow UPDATEs left alone (INSERT-only tip)
- Account-deletion anonymization UPDATEs left alone (`started_by` cleared via
  `ON DELETE SET NULL`)
- Contested with #1628/#1839 after both land without soft-seq stamps (alone-OK
  #1627 attributed cancelled fixture then needs `cancelled_by`; this soft-seq
  stamps it)
- Orthogonal to tip stacks through #1839 (count-session workflow-actor /
  restaurant-memory decision-actor / decision-time, recipe-version verified_by /
  verified_at, supplier-item verified_by / verified_at, ingredient-substitution
  verified_by / verified_at, purchase-order submitted_at, setup-attachment
  created_by, autonomy-rule updated_by / created_by, supplier-order sent_by /
  sent_at, supplier delivery verified_by, mise_actions / activity /
  sales_imports / count-session approved-submit / outreach / recipe
  confirmation evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **25**; pgTAP plan **8**
- focused suite — **4/4** passed
- `npm test` — **1344** total / **1337** pass / **0** fail / **7** cancelled
  (inherited `recalculationCycles` withTimeout parent cancellations)
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1627 / #1295** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.

## Suggested merge order

… → **#1839** → **this PR** (close #1627/#1295 when this merges; #1839 already
includes #1838…#1690).
