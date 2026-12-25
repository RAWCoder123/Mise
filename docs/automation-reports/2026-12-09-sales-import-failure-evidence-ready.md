# Ready cut: sales_imports failure evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/sales-imports-failure-evidence-ready`  
Ready re-cut of draft **#1322**

## Gap

`sales_imports.error_message` is nullable because non-failure statuses
(`queued`, `processing`, `completed`) legitimately leave it null. Soft table
constraints do not require failure text on failed rows. Hosted
`service_record_square_sync_failure` already stamps a bounded reason, but
direct / `service_role` inserts can still mint unexplained failed imports.
Client DML is already revoked; service_role / direct INSERT paths still
reach the table.

## Change

- Domain helper `validateSalesImportFailureEvidence`
  (`missing_error_message`)
- Additive migration
  `20261210630000_sales_import_failure_evidence.sql`
  (soft-seq rename past tip approved count-session submit-time evidence
  `20261210620000`; originally `20261209050000`)
- BEFORE INSERT tip only — intentionally **no** NOT NULL / CHECK restore
  (preserves non-failure rows)
- Does not rewrite Square sync / CSV import writers
- Does not require failure evidence for queued / processing / completed
  statuses
- pgTAP plan=8 from assertion call sites

## Alone-OK

Ready re-cut of draft **#1322** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks #1263–#1321 / ready cuts through #1648,
mise_actions failure-evidence tip (#1305 / #1647), rollback-evidence tip
(#1306 / #1648), executed_at tip (#1304 / #1646), decision-actor tip
(#1298 / #1644), locale / ASCII-C pins, and inventory / purchase-line /
count-session / supplier-delivery / activity actor tips. Alone-OK versus
other tip stacks — no soft-seq stamps required; existing fixtures INSERT
completed / processing / queued rows without `error_message`, and no
fixture INSERTs a successful `failed` row without failure text.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=8 from assertion call sites)
- `npm test` — 687 tests / 680 pass / 0 fail / 7 cancelled (withTimeout baseline)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1322**.

Deploy the additive migration before hosted use.
