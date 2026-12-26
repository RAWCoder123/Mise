# Ready cut: setup_attachments created_by INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-setup-attachment-created-by-evidence-ready`  
Ready re-cut of draft **#1316**

## Gap

`setup_attachments.created_by` is nullable so account-deletion anonymization
can clear only the deleted operator's auth identity (`ON DELETE SET NULL`).
Hosted `public.save_restaurant_setup` already stamps `auth.uid()` into
`created_by` on INSERT, but direct / `service_role` inserts can still mint
unattributable setup attachments with `created_by = null`. Client DML is
already revoked; service_role / direct INSERT paths still reach the table.

## Change

- Domain helper `validateSetupAttachmentCreatedByEvidence`
  (`missing_created_by`)
- Additive migration
  `20261208180000_setup_attachment_created_by_evidence.sql`
  (forward-dated past `20261208170000` purchase-order submitted_at tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL / CHECK restore
  (preserves account-deletion anonymization UPDATEs)
- Does not rewrite `save_restaurant_setup`
- pgTAP plan=8 from assertion call sites

## Alone-OK

Ready re-cut of draft **#1316** onto `origin/main` @ `78da7376`. Orthogonal to
setup_attachments locale / ASCII-C / kind-status pins, autonomy-rule
created_by / updated_by tips (#1303 / #1317), purchase-order submitted_at tip
(#1637 / #1315), ingredient / recipe / supplier-item verified tips
(#1631–#1636), and tip stacks #1263–#1315. Soft-sequential preferred if
another `setup_attachments` BEFORE INSERT tip merges first.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=8 from assertion call sites)
- `npm test` — 680 pass / 0 fail / 7 cancelled (inherited withTimeout parent cancellations)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1316**.

Deploy the additive migration before hosted use.
