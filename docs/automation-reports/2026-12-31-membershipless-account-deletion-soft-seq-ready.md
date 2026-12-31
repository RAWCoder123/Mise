# Soft-seq: Membershipless account deletion (2026-12-31)

## Summary

Soft-seq ready cut of draft **#203** onto tip **#1955**
(`cursor/mise-004b-pattern-advisory-quantity-soft-seq-ready` @ `515538af`).

Signed-in users with zero active restaurant memberships can delete their Auth
account from the Setup pending-access screen (App Store / privacy requirement).
Restaurant-scoped deletion is unchanged.

## Soft contested

Keep tip soft-refresh fail-closed stack (Inventory/Insights/Orders/Settings/
Gmail/POS), inventory count/detail draft preserve, Recipes draft preserve,
MISE-004B pattern advisory quantity, pilot readiness gates, tip-stack CTS pins,
staff-waste tip + count hubReady gates, tip unlink + POS depletion diagnostics,
MOQ / safety-stock / delivery-schedule recommendation triggers.

Overlapping paths were auto-merged cleanly: `i18n/catalog.ts`,
`scripts/security-backend.mjs`, `services/application/restaurant.ts`,
`services/repositories/{demoRepository,repositoryContracts,supabaseRepository}.ts`.

## Migration remap

Draft timestamp `20260827090000` soft-seq remaps to
`20261211840000_membershipless_account_deletion.sql` after tip
`20261211830000_mise_004b_pattern_advisory_quantity.sql`. No tip migration
rewrites `service_plan_account_deletion` after the July durable-audit baseline,
so the remap is ordering hygiene for the tip stack rather than a snapshot
collision fix.

## Paths

- `app/(auth)/setup.tsx`
- `supabase/functions/delete-account/index.ts`
- `supabase/functions/_shared/mise.ts`
- `supabase/migrations/20261211840000_membershipless_account_deletion.sql`
- `supabase/tests/database/account_deletion.test.sql`
- `services/application/restaurant.ts`
- `services/repositories/repositoryContracts.ts`
- `services/repositories/demoRepository.ts`
- `services/repositories/supabaseRepository.ts`
- `scripts/security-backend.mjs`
- `i18n/catalog.ts`
- `tests/accountDeletionMigration.test.ts`
- `docs/automation-reports/2026-08-27-membershipless-account-deletion.md`
- `docs/automation-reports/2026-12-31-membershipless-account-deletion-soft-seq-ready.md`

## Supersedes

Draft **#203**. Do not also merge that draft when this ready PR merges.

## Verification

- `npm run typecheck`
- focused invent pins: **9/9**
  (`accountDeletionMigration` + `accountDeletionCandidateCleanup`)
- membershipless assert call sites from source: **15**
- `accountDeletionMigration` assert call sites from source: **60**
- `npm test`: **1934/1934** (tip #1955 recorded 1933; +1)
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`

## Suggested merge

… → **#1955** → this PR. Close #203 when it merges; do not also merge #203.
