# Soft-seq ready cut: supplier email delivery failure evidence

Date: 2026-12-25  
Stacked on tip **#1814** @ `7d8ae37a`  
Branch: `cursor/mise-supplier-email-delivery-failure-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1652** (draft **#1323**)

## Gap

`private.supplier_email_deliveries.last_error_code` is nullable so sending /
sent rows can omit failure text. Soft table constraints only require provider
acceptance fields when `status = 'sent'`. Hosted fail / unknown transitions
stamp a bounded slug, but direct / SECURITY DEFINER inserts can still mint
`failed` or `unknown` deliveries with null or blank `last_error_code` — a
terminal non-success claim that Activity / audit analysis cannot explain.

## Change

- Domain helper `validateSupplierEmailDeliveryFailureEvidence`
  (`missing_last_error_code`)
- Additive migration renamed
  `20261209080000` → `20261210600000_supplier_email_delivery_failure_evidence.sql`
  past tip recipe confirmed-by evidence `20261210590000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-error CHECK
- Does not rewrite Gmail claim / fail / complete writers
- Does not require `last_error_code` for sending / sent inserts
- Failure UPDATEs remain allowed (INSERT-only tip)
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `d8dd14be` onto tip **#1814** was clean.

- completed `supplier_orders` fixtures already stamp `sent_at` /
  `sent_by_user_id` for #1640 / #1641 Alone-OK
- tip sibling `supplier_email_deliveries` fixtures INSERT `sending` (left
  alone) or UPDATE into failed/unknown with evidence — no additional
  soft-seq fixture stamps required
- leave sending / sent inserts alone

## Verification

- Assertion call sites from source: TS `assert.*` **31**; pgTAP plan **9**
- focused suite — **4/4** passed
- `npm test` — **1244** total / **1237** pass / **0** fail / **7** cancelled
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1652 / #1323** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
