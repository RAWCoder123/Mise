# Soft-seq: Hosted password reset (2026-12-31 16:00Z)

## Summary

Soft-seq draft **#225** onto tip **#1959** (Support URL fail-closed).
Cherry-pick of `f6dcf3f4` auto-merged cleanly on contested Login / i18n /
mobile-route-smoke paths while keeping tip Terms legal link, purchase-line /
POS-depletion / Terms smoke routes, and tip `termsUrl` + `privacyUrl` +
`supportUrl` fail-closed scaffolding.

## Soft contested

Keep tip Inventory/Insights/Orders/Settings/Gmail/POS soft-refresh + inventory
count/detail + Recipes draft preserve / MISE-004B / tip-stack CTS pins /
staff-waste tip + count hubReady gates / tip unlink + POS depletion /
MOQ+safety+delivery triggers / membershipless account deletion / Terms URL
scaffolding / Privacy URL fail-closed / Support URL fail-closed.

## Implemented (from #225)

- Domain: `services/domain/authRecovery.ts`
- Presentation: login/reset notice helpers
- Session: recovery request/complete, scoped recovery deep-link exchange,
  fail-closed invalid-link StatusNotice
- UI: Login forgot-password + `/reset-password`
- Local Auth redirect: `mise://reset-password` (+ Expo Go) in
  `supabase/config.toml`
- i18n EN / ES / zh-Hans for reset copy

## Verification

- `npm run typecheck` passed
- focused invent pins 12/12 (`authRecovery` + `authLoginPresentation`)
- invent assert call sites from source: 67
- `npm test` 1949/1949 (tip #1959 recorded 1937; +12)
- `npm run security:static` / `security:backend` / `design:static` passed

## Notes

- Supersedes draft **#225** — do not also merge #225.
- Founder must still allowlist hosted Supabase Auth recovery redirect
  (`mise://reset-password` / production deep-link equivalents).
- Suggested merge: … → **#1958** → **#1959** → this PR.
- Classification remains **controlled pilot-ready**.
