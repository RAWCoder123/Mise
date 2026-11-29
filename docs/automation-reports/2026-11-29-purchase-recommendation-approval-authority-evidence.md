# Purchase recommendation approval_authority evidence (2026-11-29)

## Gap

`public.purchase_recommendations.approval_authority` is nullable until an
approve UPDATE stamps structured authority. Soft constraints only validate the
jsonb shape of `approval_authority` when set; they do not require
`approval_authority` whenever `approval_evaluated_at` is already stamped.
Direct / service_role inserts can still mint a non-null `approval_evaluated_at`
with `approval_authority` null on pending / approved / dismissed / ordered.
Hosted approve transitions stamp both fields together on UPDATE. Authenticated
client DML is revoked.

## Change

- Domain: `validatePurchaseRecommendationApprovalAuthorityEvidence` →
  `missing_approval_authority`
- Additive BEFORE INSERT tip only (no NOT NULL / time-implies-authority CHECK)
- Exception: `Purchase recommendation approval authority is required`
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks #1263–#1365, including the companion
approval_authority⇒approval_evaluated_at tip (#1365) and the rejected
approved-without-approval_authority tip (legacy fixtures INSERT approved with
null authority and remain allowed). Soft contested merge: companion #1365 only
— paired success fixtures stamp both fields; reject paths use distinct
exception messages.

## Verification

- `npm run typecheck`
- focused approval_authority suite
- `npm test`
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`
- Docker may be unavailable for `npm run supabase:test`
