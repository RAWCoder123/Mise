# Today pilot readiness — ready cut 2026-12-03

## Source
- Draft PR #148 `cursor/mise-product-inspection-today-readiness` @ `708a3573`
- Rebased onto `origin/main` `78da7376` as `cursor/mise-today-pilot-readiness-ready`

## Behavior
- Today loads `fetchPilotReadiness` with the daily operating plan
- Fail-closed banner when readiness is missing/failed
- Incomplete areas surface repair chips with exact routes
- Soft reload clears prior readiness so stale chips cannot remain actionable
- Owner/admin get actionable POS and Gmail reconnect chips
- Managers still see those incomplete areas, but POS/Gmail chips become owner-handoff notices without connection navigation

## Evidence
- `npm run typecheck`
- Focused: `tests/todayPilotReadiness.test.ts`, `tests/pilotUiSafety.test.ts`
- Prefer after Home/Orders readiness UI (#1463) and approve app gate (#1460)

## Close when merged
- Draft #148
