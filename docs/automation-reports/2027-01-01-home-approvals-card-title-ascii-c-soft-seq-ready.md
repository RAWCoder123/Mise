# Soft-seq: MISE-005WO Home ApprovalsSection card.title ASCII C

## Alone-OK draft superseded

- Draft **#1049** — MISE-005WO: pin Home ApprovalsSection card.title to ASCII C
  (`cursor/mise-home-approvals-card-title-ascii-c`)

## Soft-seq tip

Stacked on tip **#1971**
(`cursor/mise-home-approvals-approve-button-a11y-ascii-c-soft-seq-ready` @ `e6efbdb6`).

## Defect

Home ApprovalsSection always passed raw `card.title` into the cardTitle Text.
Empty / Unicode-only-space titles rendered blank-looking approval identity on
Needs-your-approval cards; Unicode `.trim()` on padded titles would invent a
clean approval label.

## Fix

- `services/domain/presentationHomeApprovalsCardTitleIdentity.ts` — ASCII C
  single-line prep (end trim only; preserve NBSP; full C0/DEL reject)
- Soft-null via `normalizeHomeApprovalsCardTitle` before the cardTitle Text
- Localized fallback `home.approvals.cardTitle.none` (EN / ES / zh-Hans)

## Tip adaptations

- Preserve stacked MISE-005ACA approve-button a11y title pin
  (`normalizeHomeApprovalsApproveButtonTitle` + accessibilityLabel chrome)
- Preserve tip pilot-readiness one-tap gate
  (`canOneTap = recommendationId && canOneTapRecommend`)
- Preserve tip `reviewSetup` / readiness-blocked hint copy
- Preserve tip purchase-authority recovery CTAs
  (`resolvePurchaseAuthorityBlockerRecovery`)
- Keep `accessibilityState.disabled` aligned with tip:
  `Boolean(approvingId) || (canOneTap && approvalBlocked)`
- Soft-contested tip stack through #1971 remains intact (soft-refresh /
  draft-preserve / MISE-004B / membershipless / Terms/Privacy/Support /
  hosted password reset / inventory item create / waste floor / receipt
  ceiling / waste recovery / inventory adjustment / inventory usage /
  count begin-or-resume / Home Gmail sender failure / Home POS connection
  failure / Home+Orders purchase-authority recovery / Home Approvals
  approve-button a11y ASCII C)

## Alone-OK

Leaves ApprovalsSection `recommendedAction` cardBody (#1134 / MISE-005YB),
`whyItMatters` meta line (#1135 / MISE-005YC), and Home StatusNotice approval
titles (#1011 / MISE-005VC) alone. Does not share those identity modules.

## Inventing / bypass proof

- Raw `"\u2003"` / `""` `card.title` previously still rendered as the cardTitle
  Text with no localized none fallback
- `"\u2003Approve chicken reorder\u2003".trim() === "Approve chicken reorder"`
  inventing equality
- ASCII C soft-null restores localized `home.approvals.cardTitle.none`

## Verification

- Focused `tests/homeApprovalsCardTitleAsciiC.test.ts` (5/5; **59** assertion
  call sites counted from source: 30+13+9+4+3)
- Tip invent `tests/homeApprovalsApproveButtonTitleAsciiC.test.ts` adapted to
  acknowledge stacked cardTitle ownership while keeping **67** assert-site
  count (34+13+9+8+3)
- `npm run typecheck`
- `npm test` — **2017/2017** (tip #1971 recorded 2012; +5 invent suite)
- `npm run security:static`
- `npm run security:backend`
- `npm run design:static`

Baseline tip: **#1971** @ `e6efbdb6` (origin/main still `78da7376`)

## Classification

Controlled pilot-ready presentation tip. Not App Store submission-ready.

## Suggested merge

… → **#1971** → this soft-seq PR (close draft **#1049** when it merges; do not
also merge #1049).
