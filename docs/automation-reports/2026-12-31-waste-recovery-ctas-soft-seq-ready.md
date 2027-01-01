# Soft-seq: Waste recovery CTAs + post-deletion session clear (2026-12-31 20:00Z)

## Summary

Soft-seq draft **#308** onto tip **#1963** (receipt on-hand ceiling preflight).
Waste hub summary CTA follows `recommendedAction` instead of always “Record
waste”, and successful Auth account deletion always clears local session
(including tip membershipless setup deletion).

## Soft contested

Keep tip soft-refresh / draft-preserve / MISE-004B / membershipless / Terms /
Privacy / Support URL / hosted password reset / inventory item create / waste
floor / receipt ceiling / tip purchase-unit path / tip flush-result specialized
rejects / tip magnitude+scale+generic quantity transport pin distances / tip
waste hub record picker (`openRecordPicker`) / tip `?operation=waste` item
paths / tip `review_spoilage` analysis action.

## Tip adaptation (not in original #308)

- Handle tip `review_spoilage` recommended action with dedicated CTA + label.
- Item deep-links use tip `?operation=waste` (matches `wasteItemPath`).
- Logging actions (`start_logging` / `keep_logging`) open tip’s in-hub record
  picker instead of navigating to `/inventory`.
- Membershipless setup deletion (`deleteAccount(null)`) also uses
  `clearSessionAfterAccountDeletion`.

## Implemented (from #308)

- `services/presentation/wasteRecoveryPresentation.ts`
- Waste hub summary CTA wiring
- `clearSessionAfterAccountDeletion` + resilient `signOut` in session context
- Settings post-delete local session clear
- i18n EN / ES / zh-Hans action labels
- Presentation + UI pin tests

## Verification

- `npm run typecheck`
- focused invent pins (`wasteRecoveryPresentation`, UI pins)
- invent assert call sites from source for UI pin tests
- `npm test`
- `npm run security:static` / `security:backend` / `design:static`

## Notes

- Supersedes draft **#308** — do not also merge #308.
- Suggested merge: … → **#1962** → **#1963** → this PR.
- Classification remains **controlled pilot-ready**.
