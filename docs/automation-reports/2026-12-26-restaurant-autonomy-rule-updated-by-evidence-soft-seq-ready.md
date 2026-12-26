# Soft-seq ready cut: restaurant autonomy-rule updated_by evidence

Date: 2026-12-26  
Stacked on tip **#1827** @ `c4d6eba0`  
Branch: `cursor/mise-autonomy-rule-updated-by-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1639** (draft **#1317**)

## Gap

`restaurant_autonomy_rules.updated_by` is nullable so account-deletion
anonymization can clear only the deleted operator's auth identity
(`ON DELETE SET NULL`). Hosted `public.upsert_restaurant_autonomy_rule`
already stamps `auth.uid()` into `updated_by` on INSERT, but direct /
`service_role` inserts can still mint unattributable autonomy rules with
`updated_by = null`. Client DML is already revoked; service_role / direct
INSERT paths still reach the table. The sibling created_by tip (#1642 /
soft-seq **#1825** / draft **#1303**) closes creator attribution; this tip
closes updater attribution on INSERT.

## Change

- Domain helper `validateRestaurantAutonomyRuleUpdatedByEvidence`
  (`missing_updated_by`)
- Additive migration renamed
  `20261208190000` → `20261210730000_restaurant_autonomy_rule_updated_by_evidence.sql`
  past tip supplier-order sent_by evidence `20261210720000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL / CHECK restore
  (preserves account-deletion anonymization UPDATEs)
- Does not rewrite `upsert_restaurant_autonomy_rule`
- Null-updated_by reject probe stamps `created_by` so the suite stays
  Alone-OK beside sibling created_by tip (#1642 / soft-seq **#1825** /
  draft **#1303**)
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `b498ed69` onto tip **#1827** was clean.

- Tip has no `restaurant_autonomy_rules` INSERT fixtures outside the sibling
  created_by evidence suite (already stamps `updated_by` for Alone-OK)
- Leave account-deletion anonymization UPDATEs alone (INSERT-only tip)
- Orthogonal to tip stacks through #1827 (supplier-order sent_by / sent_at /
  autonomy-rule created_by / supplier delivery verified_by / mise_actions
  decision actor / activity resolution / mise_actions
  executed_at/failure/rollback / sales_imports / count-session / outreach /
  recipe / OAuth evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **24**; pgTAP plan **8**
- focused suite — **4/4** passed
- `npm test` — **1296** total / **1296** pass / **0** fail / **0** cancelled
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1639 / #1317** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
