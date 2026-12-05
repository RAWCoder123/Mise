# Supplier item verified actor⇒time evidence

Date: 2026-12-05  
Branch: `cursor/mise-supplier-item-verified-actor-time-evidence-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1378

## Gap

Soft status tips require `verified_by` / `verified_at` only when
`supplier_items.verification_status` is already `verified`. Direct INSERT can
still mint `verified_by` without `verified_at` on `draft` (or any) rows.
Writers stamp actor and time together via UPDATE. Dual of status⇒actor /
status⇒time tips (#1313 / #1314); mirrors POS catalog actor⇒time tip (#1374).

## Change

- Domain `validateSupplierItemVerifiedActorTimeEvidence` → `missing_verified_at`
- Additive BEFORE INSERT tip only (intentionally no actor-implies-time CHECK)
- Exception reuses #1314: `Supplier item verification time is required`
- pgTAP plan = 10 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1377, including #1313 / #1314. Soft contested
merge: those verified fixtures already stamp matching times. Null-actor inserts
and account-deletion anonymization UPDATEs remain allowed.

## Verification

- `npm run typecheck` — passed
- focused suite — 4/4 passed
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; pgTAP plan committed from assertion call sites

