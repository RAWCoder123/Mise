# Soft-seq ready cut: mise_actions decision actor INSERT evidence

Date: 2026-12-26  
Stacked on tip **#1822** @ `2d038b2b`  
Branch: `cursor/mise-actions-decision-actor-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1644** (draft **#1298**)

## Gap

`mise_actions.approved_by` is nullable so account-deletion anonymization can
clear only the deleted operator's auth identity (`ON DELETE SET NULL`). Hosted
`public.decide_mise_action` stamps `auth.uid()` into `approved_by` via UPDATE
for approve and reject decisions, but direct / `service_role` inserts can still
mint unattributable `approved` / `rejected` actions with `approved_by = null`.
Client DML is already revoked; service_role / direct INSERT paths still reach
the table. Pre-decision inserts (`prepared` / `waiting_for_approval`)
legitimately leave `approved_by` null.

## Change

- Domain helper `validateMiseActionsDecisionActorEvidence`
  (`missing_approved_by`)
- Additive migration renamed
  `20261209000000` → `20261210680000_mise_actions_decision_actor_evidence.sql`
  past tip activity resolution actor evidence `20261210670000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-actor CHECK (preserves account-deletion anonymization
  UPDATEs that clear `approved_by` while keeping decision status)
- Does not rewrite `decide_mise_action`
- Does not require `approved_by` when status is still pre-decision
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `64c82b64` onto tip **#1822** was clean.

- Tip mise_actions sibling fixtures INSERT `waiting_for_approval` / `executed` /
  `failed` / `reversed` without `approved` or `rejected` — left alone
- Tip activity_events fixtures do not INSERT approved/rejected mise_actions —
  left alone
- Pre-decision waiting inserts remain valid without `approved_by`
- No tip-required evidence stamping needed on this tip's attributed
  approved/rejected accept probes (tip executed_at / failure / rollback guards
  do not apply to those statuses)
- Orthogonal to tip stacks through #1822 (activity resolution actor, mise_actions
  executed_at / failure / rollback, sales_imports failure, approved
  count-session submit-time / submitter, supplier email delivery failure,
  recipe confirmed-by, outreach, OAuth, POS catalog evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **26**; pgTAP plan **11**
- focused suite — **4/4** passed (16/16 with tip mise_actions evidence siblings)
- `npm test` — **1276** total / **1276** pass / **0** fail / **0** cancelled
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1644 / #1298** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
