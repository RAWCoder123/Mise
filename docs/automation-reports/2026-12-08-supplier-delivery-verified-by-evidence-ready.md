# Ready cut: supplier delivery verified_by INSERT evidence

Date: 2026-12-08  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-supplier-delivery-verified-by-evidence-ready`  
Ready re-cut of draft **#1297**  
**Superseded by soft-seq ready cut** on
`cursor/mise-supplier-delivery-verified-by-evidence-soft-seq-ready`
(stacked on tip #1823). Do not also merge this alone-OK tip.

## Gap

`supplier_deliveries.verified_by` is nullable so account-deletion anonymization
can clear only the deleted operator's auth identity (`ON DELETE SET NULL`).
Hosted `public.record_supplier_delivery` already stamps `auth.uid()` into
`verified_by` on INSERT, but direct / `service_role` inserts can still mint
unattributable physical-receipt records with `verified_by = null`. Client DML
is already revoked; service_role / direct INSERT paths still reach the table.

## Change

- Domain helper `validateSupplierDeliveryVerifiedByEvidence`
  (`missing_verified_by`)
- Additive migration
  `20261210690000_supplier_delivery_verified_by_evidence.sql`
  (soft-seq renamed past tip mise_actions decision actor evidence
  `20261210680000`; originally `20261208230000` past `20261208220000`
  autonomy-rule created_by tip)
- BEFORE INSERT tip only — intentionally **no** NOT NULL / CHECK restore
  (preserves account-deletion anonymization UPDATEs)
- Does not rewrite `record_supplier_delivery`
- pgTAP plan=8 from assertion call sites
- Sent `supplier_orders` fixtures stamp `sent_at` + `sent_by_user_id` so the
  suite stays Alone-OK beside #1640 / #1641

## Alone-OK

Ready re-cut of draft **#1297** onto `origin/main` @ `78da7376`. Orthogonal to
tip stacks #1263–#1319 / ready cuts through #1642, supplier-delivery canonical
receipt (#1620 / #1247), inventory / purchase-line / count-session actor tips,
and supplier-order sent_by / sent_at tips (#1640 / #1641). Soft-sequential with
#1640 / #1641: this ready cut stamps send evidence on sent-order fixtures.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed (pgTAP plan=8 from assertion call sites)
- `npm test` — 687 / 680 pass / 0 fail / 7 cancelled (inherited recalculation timeout cancellations)
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run in this environment (Docker unavailable)

## Close when merged

Close draft **#1297**.

Deploy the additive migration before hosted use.
