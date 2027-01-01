# Soft-seq: pin Home StatusNotice restaurantStatus.summary to ASCII C

Date: 2027-01-01  
Branch: `cursor/mise-home-status-summary-ascii-c-soft-seq-ready`  
Supersedes: draft **#1137** (MISE-005YE)  
Stacked on tip: **#1976** @ `faa7ed89`

## Problem

Home restaurant-status `StatusNotice` selected its message with
`approvalWhyItMatters || brief.restaurantStatus.summary` after tip POS/Gmail
connection-failure, `topRisk`, and whyItMatters gates. Empty-string and
Unicode-only-space summary copy still produced blank-looking StatusNotice body
text with no intentional localized status-sentence fallback. Unicode `.trim()`
on em-space-padded summary copy would invent a clean display summary.

## Changes

- Add `services/domain/homeStatusRestaurantSummaryIdentity.ts` (multiline
  operator_note-style ASCII C prep; soft-null on empty / Unicode-padded /
  unsafe controls)
- Route StatusNotice summary through `normalizeHomeStatusRestaurantSummary` so
  unsafe summary copy falls through to `t(statusKey)` after tip POS/Gmail /
  topRisk / whyItMatters precedence
- Soft-seq tip adaptations: preserve stacked StatusNotice whyItMatters /
  approval-title / ApprovalsSection whyItMatters / recommendedAction /
  card.title / approve-button a11y pins, tip Home POS/Gmail
  connection-failure outlook, pilot-readiness one-tap gate, and
  purchase-authority recovery CTAs
- Leave `topRisk?.trim()` and Home greeting `restaurant.name` alone

## Inventing / bypass proof

- Ending the tip message chain at an empty summary still rendered blank body text
- `Boolean("\u2003") === true` previously still rendered after skipping the
  localized status-sentence fallback
- `"\u2003Attention needed: 1 approval and 2 inventory watch items are open.\u2003".trim() ===
  "Attention needed: 1 approval and 2 inventory watch items are open."`
  inventing equality
- ASCII C soft-null restores `t(statusKey)`

## Verification

- Focused `tests/homeStatusRestaurantSummaryAsciiC.test.ts` (63 assert call
  sites from source: 30+11+10+9+3)
- Tip invent adapted while keeping StatusNotice whyItMatters **62**
  (was 61; +1 tip adaptation), StatusNotice approval-title **58** (was 57;
  +1 tip adaptation), ApprovalsSection whyItMatters **62** (was 61; +1 tip
  adaptation), recommendedAction **60**, card.title **62**, and
  approve-button a11y **70**
- `npm run typecheck`
- `npm test`
- `npm run security:static` / `security:backend`
- `npm run design:static`

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.
