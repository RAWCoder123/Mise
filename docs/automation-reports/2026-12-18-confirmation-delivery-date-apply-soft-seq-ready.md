# Soft-seq ready: confirmation delivery-date apply (2026-12-18 23:00Z)

Ready soft-seq cut of alone-OK **#1573** (and draft **#352**) onto tip **#1726**.

## Stack

- Soft-seq base tip: **#1726** `cursor/mise-delivery-evidence-timezone-fail-closed-soft-seq-ready` @ `2ad586f8`
- Ready branch: `cursor/mise-confirmation-delivery-date-apply-soft-seq-ready`
- Supersedes: alone-OK **#1573** and draft **#352** (do not also merge those; close when this merges)

## Change

- Domain: propose/select apply candidates; refuse cross-tenant, non-sent, rejected/unverified, missing/invalid timestamps, and already-applied dates
- Additive RPC `apply_supplier_confirmation_delivery_date` (owner/admin/manager, `auth.uid()`), restaurant-timezone conversion, activity + audit evidence
- Demo seed confirmation + hosted/demo repository parity
- Orders detail CTA with EN/ES/zh-Hans copy

## Recon

- Cherry-pick of `46f81b0b` onto tip `#1726` conflicted in `app/orders/[id].tsx` (kept tip storage-location receive state + incoming confirmation apply state) and `services/application/orders.ts` (kept tip `fetchLatestSupplierOrderDeliveryEvidence` + incoming `applySupplierConfirmationDeliveryDate`)
- Migration renamed to `20261110270000` (tip tip `20261110260000`); migration test path updated
- Orthogonal to contested receive stacks (#670/#1108–#1109); does not invent confirmation timestamps

## Verification

- Assertion call sites counted from source: **42**
- `npm run typecheck`
- focused confirmation-apply + delivery-evidence timezone — 9/9
- `npm test` — 886 total / 879 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` + `security:backend`
- `npm run design:static`

## Paths

- `services/domain/supplierConfirmationDeliveryApply.ts`
- `services/application/orders.ts`
- `services/repositories/{repositoryContracts,demoRepository,supabaseRepository}.ts`
- `services/demo/replaceableDemoData.ts`
- `app/orders/[id].tsx`
- `i18n/catalog.ts`
- `supabase/migrations/20261110270000_apply_supplier_confirmation_delivery_date.sql`
- `tests/supplierConfirmationDeliveryApply*.test.ts`
- `docs/automation-reports/2026-09-02-confirmation-delivery-apply.md`
- `docs/automation-reports/2026-12-18-confirmation-delivery-date-apply-soft-seq-ready.md`
