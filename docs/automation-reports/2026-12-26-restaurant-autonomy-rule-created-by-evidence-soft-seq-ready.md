# Soft-seq ready cut: restaurant autonomy-rule created_by evidence

Date: 2026-12-26  
Stacked on tip **#1824** @ `304e2017`  
Branch: `cursor/mise-autonomy-rule-created-by-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1642** (draft **#1303**)

## Gap

`restaurant_autonomy_rules.created_by` is nullable so account-deletion
anonymization can clear only the deleted operator's auth identity
(`ON DELETE SET NULL`). Hosted `public.upsert_restaurant_autonomy_rule`
already stamps `auth.uid()` into `created_by` on INSERT, but direct /
`service_role` inserts can still mint unattributable autonomy rules with
`created_by = null`. Client DML is already revoked; service_role / direct
INSERT paths still reach the table. The sibling updated_by tip (#1639 /
#1317) closes updater attribution; this tip closes creator attribution on
INSERT.

## Change

- Domain helper `validateRestaurantAutonomyRuleCreatedByEvidence`
  (`missing_created_by`)
- Additive migration renamed
  `20261208220000` → `20261210700000_restaurant_autonomy_rule_created_by_evidence.sql`
  past tip supplier delivery verified_by evidence `20261210690000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL / CHECK restore
  (preserves account-deletion anonymization UPDATEs)
- Does not rewrite `upsert_restaurant_autonomy_rule`
- Null-created_by reject probe stamps `updated_by` so the suite stays
  Alone-OK beside sibling updated_by tip (#1639 / #1317)
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `6cd0b701` onto tip **#1824** was clean.

- Tip has no `restaurant_autonomy_rules` INSERT fixtures outside this suite
- Leave account-deletion anonymization UPDATEs alone (INSERT-only tip)
- Orthogonal to tip stacks through #1824 (supplier delivery verified_by /
  mise_actions decision actor / activity resolution / mise_actions
  executed_at/failure/rollback / sales_imports / count-session / outreach /
  recipe / OAuth evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **24**; pgTAP plan **8**
- focused suite — **4/4** passed
- `npm test` — **1284** total / **1277** pass / **0** fail / **7** cancelled
  (inherited `recalculationCycles` event-loop cancellations; not introduced by
  this tip)
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1642 / #1303** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
