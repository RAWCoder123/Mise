# Soft-seq ready cut: activity_events user-actor evidence

Date: 2026-12-26  
Stacked on tip **#1840** @ `933b7190`  
Branch: `cursor/mise-activity-user-actor-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1626** (draft **#1301**)

## Gap

`activity_events.actor_user_id` is nullable so mise / system / integration
actors can leave it null, and so account-deletion anonymization can clear only
the deleted operator's auth identity while preserving the activity's
operational history (`ON DELETE SET NULL` + the append-only UPDATE escape).
Hosted `private.append_activity_event` forwards `actor_type` and
`actor_user_id` without requiring them to agree. Direct inserts can still mint
`actor_type = 'user'` with `actor_user_id = null` — an unattributable human
action that Activity / audit analysis cannot pin to an operator.

## Change

- Domain helper `validateActivityUserActorEvidence` (`missing_actor_user_id`)
- Additive migration renamed
  `20261208060000` → `20261210860000_activity_user_actor_evidence.sql`
  past tip count-session started-by evidence `20261210850000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL / user-implies-actor
  CHECK (preserves account-deletion anonymization UPDATEs that clear
  `actor_user_id`; orthogonal to tip activity resolution-actor tip #1822)
- Does not rewrite `append_activity_event`
- Does not require `resolved_by` / `resolved_at` at INSERT
- Tip #1822 resolution fixtures stamp `actor_user_id` on user-attributed
  inserts for Alone-OK with this tip
- Own fixtures leave `resolved_at` null (status `completed` / append paths) for
  Alone-OK with tip #1822
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `21d46c01` onto tip **#1840** was clean.

- Tip `tenant_isolation` mentions `activity_events` only in the table
  allowlist (no INSERT fixtures) — soft contested, Alone-OK
- Tip already has companion `activity_events` BEFORE INSERT tip (resolution
  actor #1822) — Alone-OK as orthogonal second trigger on this table
- Tip count-session / restaurant-memory / recipe-version / supplier-item /
  ingredient-substitution / purchase-order / setup-attachment / autonomy /
  supplier-order / delivery / mise_actions / sales_imports evidence tips
  target other tables — orthogonal
- Workflow UPDATEs left alone (INSERT-only tip)
- Account-deletion anonymization UPDATEs left alone (`actor_user_id` cleared
  via `ON DELETE SET NULL`)
- Contested with #1822 after both land without soft-seq stamps (alone-OK
  #1626 attributed resolution fixture then needs `actor_user_id`; this
  soft-seq stamps tip #1822 fixtures)
- Orthogonal to tip stacks through #1840 (count-session started-by /
  workflow-actor / restaurant-memory decision-actor / decision-time /
  recipe-version verified_by / verified_at / supplier-item verified_by /
  verified_at / ingredient-substitution verified_by / verified_at /
  purchase-order submitted_at / setup-attachment created_by / autonomy-rule
  updated_by / created_by / supplier-order sent_by / sent_at / supplier
  delivery verified_by / mise_actions / activity resolution / sales_imports /
  count-session approved-submit / outreach / recipe confirmation evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **26**; pgTAP plan **11**
- focused suite — **4/4** passed (user-actor); tip resolution suite still **4/4**
  after Alone-OK `actor_user_id` stamps
- `npm test` — **1348** total / **1341** pass / **0** fail / **7** cancelled
  (inherited `recalculationCycles` withTimeout parent cancellations)
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1626 / #1301** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.

## Suggested merge order

… → **#1840** → **this PR** (close #1626/#1301 when this merges; #1840 already
includes #1839…#1690).
