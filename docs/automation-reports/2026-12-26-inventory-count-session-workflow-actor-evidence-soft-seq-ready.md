# Soft-seq ready cut: inventory_count_sessions workflow-actor evidence

Date: 2026-12-26  
Stacked on tip **#1838** @ `b645a436`  
Branch: `cursor/mise-count-session-workflow-actor-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1628** (draft **#1296**)

## Gap

`inventory_count_sessions.submitted_by` / `approved_by` / `cancelled_by` are
nullable so account-deletion anonymization can clear only the deleted
operator's auth identity while preserving the session's operational history
(`ON DELETE SET NULL`). Soft CHECKs already require the matching `*_at`
timestamp when status is submitted / approved / cancelled, but they do not
require the matching actor column. Hosted submit / approve / cancel RPCs stamp
`p_actor_user_id` via UPDATE. Direct inserts can still mint a terminal-status
count session with a matching timestamp and a null workflow actor — an
unattributable submit / approve / cancel that Activity / audit analysis cannot
pin to an operator.

## Change

- Domain helper `validateInventoryCountSessionWorkflowActorEvidence`
  (`missing_submitted_by` / `missing_approved_by` / `missing_cancelled_by`)
- Additive migration renamed
  `20261208080000` → `20261210840000_inventory_count_session_workflow_actor_evidence.sql`
  past tip restaurant-memory decision-actor evidence `20261210830000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-actor CHECK (preserves account-deletion anonymization UPDATEs
  that clear workflow actors; orthogonal to tip approved-submit tips #1816/#1817)
- Does not rewrite begin / submit / approve / cancel writers
- Null approver reject stamps `submitted_by` / `submitted_at` for Alone-OK with
  tip #1816/#1817
- Attributed approved accept already stamps submitted evidence (prior soft-seq
  stamp on #1628 for stacking #1320/#1321)
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `271ee190` + `4c7bed09` onto tip **#1838** was clean.

- Tip `tenant_isolation` mentions `inventory_count_sessions` only in the table
  allowlist (no INSERT fixtures) — soft contested, Alone-OK
- Tip already has companion `inventory_count_sessions` BEFORE INSERT tips
  (approved submitter #1816 / submit-time #1817) — Alone-OK as orthogonal
  third trigger on this table
- Tip restaurant-memory / recipe-version / supplier-item /
  ingredient-substitution / purchase-order / setup-attachment / autonomy /
  supplier-order / delivery / mise_actions / activity / sales_imports /
  outreach / recipe confirmation evidence tips target other tables — orthogonal
- Workflow UPDATEs left alone (INSERT-only tip)
- Account-deletion anonymization UPDATEs left alone (workflow actors cleared;
  soft CHECKs preserve matching `*_at`)
- Contested with #1627 after both land (#1627 attributed cancelled fixture then
  needs `cancelled_by`)
- Orthogonal to tip stacks through #1838 (restaurant-memory decision-actor /
  decision-time, recipe-version verified_by / verified_at, supplier-item
  verified_by / verified_at, ingredient-substitution verified_by / verified_at,
  purchase-order submitted_at, setup-attachment created_by, autonomy-rule
  updated_by / created_by, supplier-order sent_by / sent_at, supplier delivery
  verified_by, mise_actions / activity / sales_imports / count-session
  approved-submit / outreach / recipe confirmation evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **36**; pgTAP plan **11**
- focused suite — **4/4** passed
- `npm test` — **1340** total / **1340** pass / **0** fail / **0** cancelled
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1628 / #1296** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.

## Suggested merge order

… → **#1838** → **this PR** (close #1628/#1296 when this merges; #1838 already
includes #1837…#1690).
