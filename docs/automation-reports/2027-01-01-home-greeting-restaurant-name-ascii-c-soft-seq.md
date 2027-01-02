# Soft-seq: pin Home greeting restaurant.name to ASCII C

Date: 2027-01-01  
Branch: `cursor/mise-home-greeting-restaurant-name-ascii-c-soft-seq-ready`  
Supersedes: draft **#1044** (MISE-005WJ)  
Stacked on tip: **#1979** @ `fa3c3a0d`

## Problem

Home greeting subtext always interpolated raw `restaurant.name` into
`home.greeting.subtext` whenever a restaurant object existed past the early
no-restaurant return. Empty / Unicode-only-space names rendered blank-looking
`{restaurant}` identity; Unicode `.trim()` on padded names would invent a clean
restaurant label before interpolation.

## Changes

- Add `services/domain/presentationHomeGreetingRestaurantNameIdentity.ts`
  (ASCII C single-line prep; soft-null on empty / Unicode-padded / controls)
- Route Home greeting `{restaurant}` through
  `normalizeHomeGreetingRestaurantName` so unsafe names fall through to new
  localized `home.greeting.subtext.none` (EN / ES / zh-Hans)
- Soft-seq tip adaptations: preserve stacked StatusNotice topRisk / summary /
  whyItMatters / approval-title / ApprovalsSection whyItMatters /
  recommendedAction / card.title / approve-button a11y pins, tip Home
  POS/Gmail connection-failure StatusNotice titles, StatusNotice low-stock
  itemName ASCII C, pilot-readiness one-tap gate, and purchase-authority
  recovery CTAs
- Leave Autonomy / Memory / Activity / Support / Privacy / Count / Insights
  subtitle restaurant.name paths, Ask Mise restaurant.name, Settings profile /
  workspace / team paths, Inventory hub item.item_name (#1056), and Daily
  Report sales top-item itemName (#1063) alone

## Inventing / bypass proof

- `Boolean("\u2003") === true` previously still chose `home.greeting.subtext`
  and interpolated blank-looking restaurant identity
- `"\u2003Luna Bistro\u2003".trim() === "Luna Bistro"` inventing equality
- ASCII C soft-null restores `home.greeting.subtext.none`

## Verification

- Focused `tests/homeGreetingRestaurantNameAsciiC.test.ts` invent pins **92**
  assert call sites from source
- Tip invent adapted for stacked greeting (leave-alone → normalize pins):
  lowStock **67**, topRisk **67**, summary **64**, whyItMatters **63**,
  Approvals whyItMatters **63**, recommendedAction **61**, card.title **63**;
  approval-title **58** and approve-button a11y **70** unchanged
- `npm run typecheck`
- `npm test`
- `npm run security:static` / `security:backend`
- `npm run design:static`

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.
