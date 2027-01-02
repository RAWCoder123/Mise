# Soft-seq: pin Home StatusNotice whyItMatters to ASCII C

Date: 2027-01-01  
Branch: `cursor/mise-home-status-why-it-matters-ascii-c-soft-seq-ready`  
Supersedes: draft **#1136** (MISE-005YD)  
Stacked on tip: **#1975** @ `ca4a0843`

## Problem

Home restaurant-status `StatusNotice` selected its message with
`primaryApproval?.whyItMatters ?? brief.restaurantStatus.summary` after tip
POS/Gmail connection-failure and `topRisk` branches. Empty-string and
Unicode-only-space why copy are non-nullish, so blank-looking StatusNotice body
text rendered and blocked the restaurant-status summary fallback. Unicode
`.trim()` on em-space-padded why copy would invent a clean display reason.

## Changes

- Add `services/domain/homeStatusWhyItMattersIdentity.ts` (multiline
  operator_note-style ASCII C prep; soft-null on empty / Unicode-padded /
  unsafe controls)
- Route StatusNotice message through `normalizeHomeStatusWhyItMatters` so
  unsafe why copy falls through to `brief.restaurantStatus.summary` after tip
  POS/Gmail connection-failure and `topRisk` precedence
- Soft-seq tip adaptations: preserve stacked StatusNotice approval-title /
  ApprovalsSection whyItMatters / recommendedAction / card.title /
  approve-button a11y pins, tip Home POS/Gmail connection-failure outlook,
  pilot-readiness one-tap gate, and purchase-authority recovery CTAs
- Leave `topRisk?.trim()` and Home greeting `restaurant.name` alone

## Inventing / bypass proof

- `"" ?? "SUMMARY" === ""` previously still rendered a blank StatusNotice message
- `Boolean("\u2003") === true` previously still rendered after skipping summary fallback
- `"\u2003Lunch usage was 24% above forecast.\u2003".trim() === "Lunch usage was 24% above forecast."` inventing equality
- ASCII C soft-null restores `brief.restaurantStatus.summary`

## Verification

- Focused `tests/homeStatusWhyItMattersAsciiC.test.ts` (61 assert call sites
  from source: 28+11+10+9+3)
- Tip invent adapted while keeping StatusNotice approval-title **57**
  (22+5+8+13+9), ApprovalsSection whyItMatters **61** (33+11+10+4+3),
  recommendedAction **60** (32+11+10+4+3), card.title **62** (33+13+9+4+3),
  and approve-button a11y **70** (37+13+9+8+3)
- `npm run typecheck`
- `npm test`
- `npm run security:static` / `security:backend`
- `npm run design:static`

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.
