# Soft-seq: MISE-005ACA Home Approvals approve-button a11y card.title ASCII C

## Alone-OK draft superseded

- Draft **#1242** — MISE-005ACA: pin Home Approvals approve-button a11y title to ASCII C
  (`cursor/mise-home-approvals-approve-button-a11y-ascii-c`)

## Soft-seq tip

Stacked on tip **#1970**
(`cursor/mise-home-approve-authority-recovery-soft-seq-ready` @ `7be7a505`).

## Defect

Home ApprovalsSection Needs-your-approval action Buttons had no
`accessibilityLabel`. VoiceOver / TalkBack only heard the visible "Approve" /
"Review" / "Approving…" chrome, with no approval-card title identity. When a
title is supplied for new a11y chrome, empty / Unicode-only-space titles must
not interpolate blank-looking identity, and Unicode `.trim()` on padded titles
must not invent a clean approval title.

## Fix

- `services/domain/presentationHomeApprovalsApproveButtonTitleIdentity.ts` —
  ASCII C single-line prep (end trim only; preserve NBSP; full C0/DEL reject)
- Soft-null via `normalizeHomeApprovalsApproveButtonTitle` before
  `home.approvals.approveAccessibility` / `reviewAccessibility` interpolations
- Localized fallback `home.approvals.approveAccessibility.title.none`
  (EN / ES / zh-Hans)
- `accessibilityState.disabled` mirrors tip button disable:
  `Boolean(approvingId) || (canOneTap && approvalBlocked)`

## Tip adaptations

- Preserve tip pilot-readiness one-tap gate
  (`canOneTap = recommendationId && canOneTapRecommend`)
- Preserve tip `reviewSetup` / readiness-blocked hint copy
- Preserve tip purchase-authority recovery CTAs
  (`resolvePurchaseAuthorityBlockerRecovery`)
- Soft-contested tip stack through #1970 remains intact (soft-refresh /
  draft-preserve / MISE-004B / membershipless / Terms/Privacy/Support /
  hosted password reset / inventory item create / waste floor / receipt
  ceiling / waste recovery / inventory adjustment / inventory usage /
  count begin-or-resume / Home Gmail sender failure / Home POS connection
  failure / Home+Orders purchase-authority recovery)

## Alone-OK

Leaves ApprovalsSection `cardTitle` Text display (#1049 / MISE-005WO),
`recommendedAction` cardBody (#1134 / MISE-005YB), `whyItMatters` meta line
(#1135 / MISE-005YC), and Home StatusNotice approval titles (#1011 /
MISE-005VC) alone. Does not share those identity modules.

## Inventing / bypass proof

- Prior ApprovalsSection Button had no `accessibilityLabel`
- `"\u2003Approve chicken reorder\u2003".trim() === "Approve chicken reorder"`
  inventing equality
- ASCII C soft-null restores localized
  `home.approvals.approveAccessibility.title.none`

## Verification

- Focused `tests/homeApprovalsApproveButtonTitleAsciiC.test.ts` (5/5;
  **67** assertion call sites counted from source: 34+13+9+8+3)
- `npm run typecheck`
- `npm test` — **2012/2012** (tip #1970 recorded 2007; +5 invent suite)
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`

Baseline tip: **#1970** @ `7be7a505` (origin/main still `78da7376`)

## Classification

Controlled pilot-ready accessibility tip. Not App Store submission-ready.

## Suggested merge

… → **#1970** → this soft-seq PR (close draft **#1242** when it merges; do not
also merge #1242).
