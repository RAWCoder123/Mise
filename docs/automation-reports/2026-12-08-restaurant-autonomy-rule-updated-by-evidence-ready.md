# Ready cut: restaurant autonomy-rule updated_by INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-autonomy-rule-updated-by-evidence-ready`  
Ready re-cut of draft **#1317**

## Gap

`restaurant_autonomy_rules.updated_by` is nullable so account-deletion
anonymization can clear only the deleted operator's auth identity
(`ON DELETE SET NULL`). Hosted `public.upsert_restaurant_autonomy_rule`
already stamps `auth.uid()` into `updated_by` on INSERT, but direct /
`service_role` inserts can still mint unattributable autonomy rules with
`updated_by = null`. Client DML is already revoked; service_role / direct
INSERT paths still reach the table. The sibling created_by tip (#1303)
closes creator attribution; this tip closes updater attribution on INSERT.

## Change

- Domain helper `validateRestaurantAutonomyRuleUpdatedByEvidence`
  (`missing_updated_by`)
- Additive migration
  `20261208190000_restaurant_autonomy_rule_updated_by_evidence.sql`
  (forward-dated past `20261208180000` setup-attachment created_by tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL / CHECK restore
  (preserves account-deletion anonymization UPDATEs)
- Does not rewrite `upsert_restaurant_autonomy_rule`
- pgTAP plan=8 from assertion call sites
- Null-updated_by reject probe stamps `created_by` so it stays Alone-OK
  beside #1303

## Alone-OK

Ready re-cut of draft **#1317** onto `origin/main` @ `78da7376`. Orthogonal to
tip stacks #1263–#1316 / ready cuts through #1638, autonomy-rule created_by tip
(#1303), autonomy locale / ASCII-C pins, setup-attachment created_by tip
(#1638 / #1316), supplier-order sent_by / sent_at tips (#1318 / #1319), and
ingredient / recipe / supplier-item verified tips (#1631–#1636). Contested
merge: #1303 null-created_by probe should stamp `updated_by` once this lands.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=8 from assertion call sites)
- `npm test` — 687 pass / 0 fail / 0 cancelled
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1317**.

Deploy the additive migration before hosted use.
