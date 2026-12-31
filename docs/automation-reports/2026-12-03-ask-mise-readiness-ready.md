# Ask Mise readiness grounding — ready cut 2026-12-03

## Source
- Draft PR #149 `cursor/mise-ask-readiness-grounding` @ `dabd5fa5`
- Rebased onto `origin/main` `78da7376` as `cursor/mise-ask-readiness-grounding-ready`

## Behavior
- Ask Mise answers readiness / mapping / recipients from `fetchPilotReadiness` only
- Missing readiness fails closed (no invented recommend/send/mapping claims)
- Spanish kitchen “preparación” stays prep intent; readiness uses “listos para” / “ciclo operativo”
- Recipient-ready answers require supplier routing and email delivery both ready

## Evidence
- `npm run typecheck`
- Focused: `tests/askMise.test.ts`
- Prefer after Today readiness UI and Home/Orders readiness tips

## Close when merged
- Draft #149
