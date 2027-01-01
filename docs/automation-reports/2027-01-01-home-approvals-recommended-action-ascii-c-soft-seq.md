# Soft-seq: Home ApprovalsSection recommendedAction ASCII C

Date: 2027-01-01  
Branch: `cursor/mise-home-approvals-recommended-action-ascii-c-soft-seq-ready`  
Stacked on tip: **#1972** @ `01d9a45a`  
Supersedes alone-OK draft: **#1134** (MISE-005YB)

## Problem

Home ApprovalsSection always passed raw `card.recommendedAction` into the
cardBody Text. Empty / Unicode-only-space recommended actions rendered
blank-looking action copy on Needs-your-approval cards. Unicode `.trim()` on
padded recommended actions would invent a clean action label.

## Changes

- Add `services/domain/presentationHomeApprovalsRecommendedActionIdentity.ts`
  (multiline operator_note-style ASCII C prep; soft-null on empty /
  Unicode-padded / unsafe controls)
- Route ApprovalsSection cardBody through
  `normalizeHomeApprovalsRecommendedAction` so unsafe actions fall through to
  localized `home.approvals.recommendedAction.none` (EN / ES / zh-Hans)
- Soft-seq adaptations preserve tip #1972 card.title ASCII C, tip
  MISE-005ACA approve-button a11y title pin, tip pilot-readiness one-tap gate,
  tip `reviewSetup` / `readinessBlockedHint`, tip purchase-authority recovery
  CTAs, and tip `accessibilityState.disabled` alignment
- Leave `whyItMatters` (#1135) and StatusNotice approval titles (#1011) alone

## Inventing / bypass proof

- `Boolean("\u2003") === true` previously still rendered as the cardBody Text
  with no localized none fallback
- `"\u2003Order 12 lb from Fresh Produce Co.\u2003".trim() === "Order 12 lb from Fresh Produce Co."`
  inventing equality
- ASCII C soft-null restores `home.approvals.recommendedAction.none`

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.
