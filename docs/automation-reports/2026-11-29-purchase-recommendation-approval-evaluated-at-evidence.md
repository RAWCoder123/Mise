# Purchase recommendation approval_evaluated_at evidence (2026-11-29)

## Gap

`public.purchase_recommendations.approval_evaluated_at` is nullable until an
approve UPDATE stamps evaluation time. Soft constraints only validate the jsonb
shape of `approval_authority` when set; they do not require
`approval_evaluated_at` whenever authority evidence is already stamped. Direct /
service_role inserts can still mint a non-null `approval_authority` with
`approval_evaluated_at` null on pending / approved / dismissed / ordered.
Hosted approve transitions stamp both fields together on UPDATE. Authenticated
client DML is revoked.

## Change

- Domain: `validatePurchaseRecommendationApprovalEvaluatedAtEvidence` →
  `missing_approval_evaluated_at`
- Additive BEFORE INSERT tip only (no NOT NULL / authority-implies-time CHECK)
- Exception: `Purchase recommendation approval evaluation time is required`
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1364, including ordered supplier_order_id
(#1363) and the rejected approved-without-approval_authority tip (legacy
fixtures INSERT approved with null authority and remain allowed). Soft contested
merge: none. Approve / send writers are UPDATE-only and unaffected.

## Verification

- `npm run typecheck`
- focused approval_evaluated_at suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker may be unavailable for `npm run supabase:test`
