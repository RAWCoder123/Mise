# Ready cut: restaurant autonomy-rule created_by INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-autonomy-rule-created-by-evidence-ready`  
Ready re-cut of draft **#1303**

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
- Additive migration
  `20261208220000_restaurant_autonomy_rule_created_by_evidence.sql`
  (forward-dated past `20261208210000` supplier-order sent_at tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL / CHECK restore
  (preserves account-deletion anonymization UPDATEs)
- Does not rewrite `upsert_restaurant_autonomy_rule`
- pgTAP plan=8 from assertion call sites
- Null-created_by reject probe stamps `updated_by` so it stays Alone-OK
  beside #1639

## Alone-OK

Ready re-cut of draft **#1303** onto `origin/main` @ `78da7376`. Orthogonal to
tip stacks #1263–#1319 / ready cuts through #1641, autonomy-rule updated_by tip
(#1639 / #1317), autonomy locale / ASCII-C pins, setup-attachment created_by
tip (#1638 / #1316), supplier-order sent_by / sent_at tips (#1640 / #1641), and
ingredient / recipe / supplier-item verified tips (#1631–#1636). Soft-sequential
with sibling updated_by tip (#1639): this ready cut stamps `updated_by` on
null-created_by reject probes; #1639 stamps `created_by` on null-updated_by
reject probes.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=8 from assertion call sites)
- `npm test` — 687 / 680 pass / 0 fail / 7 cancelled (inherited recalculation timeout cancellations)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1303**.

Deploy the additive migration before hosted use.
