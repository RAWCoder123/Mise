# Soft-seq: pin Home ApprovalsSection whyItMatters to ASCII C

Date: 2027-01-01  
Branch: `cursor/mise-home-approvals-why-it-matters-ascii-c-soft-seq-ready`  
Supersedes: draft **#1135** (MISE-005YC)  
Stacked on tip: **#1973** @ `3121c712`

## Problem

Home ApprovalsSection always passed raw `card.whyItMatters` into the metaLine
Text after the localized "Why it matters" label. Empty / Unicode-only-space why
copy rendered blank-looking reason text on Needs-your-approval cards; Unicode
`.trim()` on padded why copy would invent a clean reason.

## Changes

- Add `services/domain/presentationHomeApprovalsWhyItMattersIdentity.ts`
  (multiline operator_note-style ASCII C prep; soft-null on empty /
  Unicode-padded / unsafe controls)
- Route ApprovalsSection metaLine through `normalizeHomeApprovalsWhyItMatters`
  so unsafe why copy falls through to localized
  `home.approvals.whyItMatters.none` (EN / ES / zh-Hans)
- Soft-seq tip adaptations: preserve stacked card.title / recommendedAction /
  approve-button a11y pins, pilot-readiness one-tap gate, reviewSetup /
  readinessBlockedHint, and purchase-authority recovery CTAs
- Leave StatusNotice approval titles (#1011) and StatusNotice
  `primaryApproval?.whyItMatters` message pass-through alone

## Inventing / bypass proof

- `Boolean("\u2003") === true` previously still rendered after the why label
  with no localized none fallback
- `"\u2003Lunch usage was 24% above forecast.\u2003".trim() === "Lunch usage was 24% above forecast."`
  inventing equality
- ASCII C soft-null restores `home.approvals.whyItMatters.none`

## Verification

- Focused `tests/homeApprovalsWhyItMattersAsciiC.test.ts` (61 assert call sites
  from source: 33+11+10+4+3)
- Tip invent adapted while keeping 60 assert sites for recommendedAction
  (32+11+10+4+3), 62 for card.title (33+13+9+4+3), and 70 for approve-button
  a11y (37+13+9+8+3)
- `npm run typecheck`
- `npm test`
- `npm run security:static` / `security:backend`
- `npm run design:static`

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.
