# Ready cut: supplier email delivery failure evidence INSERT tip

Date: 2026-12-09  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-supplier-email-delivery-failure-evidence-ready`  
Ready re-cut of draft **#1323**

## Gap

`private.supplier_email_deliveries.last_error_code` is nullable so sending /
sent rows can omit failure text. Soft table constraints only require provider
acceptance fields when `status = 'sent'`. Hosted fail / unknown transitions
stamp a bounded slug, but direct / SECURITY DEFINER inserts can still mint
`failed` or `unknown` deliveries with null or blank `last_error_code` — a
terminal non-success claim that Activity / audit analysis cannot explain.
Client and service_role DML are already revoked; SECURITY DEFINER / direct
INSERT paths still reach the table.

## Change

- Domain helper `validateSupplierEmailDeliveryFailureEvidence`
  (`missing_last_error_code`)
- Additive migration
  `20261209080000_supplier_email_delivery_failure_evidence.sql`
  (forward-dated past `20261209070000` count-session approved submitter tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-error CHECK
- Does not rewrite Gmail claim / fail / complete writers
- Does not require `last_error_code` for sending / sent inserts
- Failure UPDATEs remain allowed (INSERT-only tip)
- pgTAP plan=9 from assertion call sites
- Soft-seq stamps `sent_at` / `sent_by_user_id` on completed supplier_orders
  fixtures so they remain Alone-OK beside #1640 / #1641

## Alone-OK / soft-seq

Ready re-cut of draft **#1323** onto `origin/main` @ `78da7376`.
Orthogonal to tip stacks #1263–#1322 / ready cuts through #1651, locale /
ASCII-C pins, inventory / purchase-line / supplier-delivery / activity actor
tips, sales_imports failure tip (#1322 / #1649), and mise_actions failure
evidence (#1305 / #1647). Soft-seq preferred after or with #1640/#1641 when
stacking completed supplier_orders fixtures. Soft additive with padded
last_error_code tip #1512 — blank-probe INSERT expects this tip's
failure-evidence message on main; if #1512 merges first it may raise the
unpadded message instead.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=9 from assertion call sites)
- `npm test` — 687 tests / 680 pass / 0 fail / 7 cancelled (withTimeout baseline)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1323**.

Deploy the additive migration before hosted use.
