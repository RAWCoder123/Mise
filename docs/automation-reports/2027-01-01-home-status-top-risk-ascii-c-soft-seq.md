# Soft-seq: pin Home StatusNotice restaurantStatus.topRisk to ASCII C

Date: 2027-01-01  
Branch: `cursor/mise-home-status-top-risk-ascii-c-soft-seq-ready`  
Supersedes: draft **#1138** (MISE-005YF)  
Stacked on tip: **#1977** @ `7da82434`

## Problem

Home restaurant-status `StatusNotice` selected its message with
`const topRisk = brief.restaurantStatus.topRisk?.trim()` then
`topRisk ? t(statusKey) : approvalWhyItMatters || restaurantStatusSummary ||
t(statusKey)` after tip POS/Gmail connection-failure gates. Unicode `.trim()`
on em-space-padded topRisk copy invents clean gate presence and forces the
localized status-sentence branch instead of the intentional why-it-matters /
summary fallthrough. Unicode-only-space topRisk is also non-nullish and would
force `t(statusKey)` under raw truthiness without soft-null.

## Changes

- Add `services/domain/homeStatusTopRiskIdentity.ts` (multiline
  operator_note-style ASCII C prep; soft-null on empty / Unicode-padded /
  unsafe controls)
- Route StatusNotice topRisk gate through `normalizeHomeStatusTopRisk` so
  unsafe topRisk copy falls through to tip `approvalWhyItMatters ||
  restaurantStatusSummary || t(statusKey)`
- Soft-seq tip adaptations: preserve stacked StatusNotice summary /
  whyItMatters / approval-title / ApprovalsSection whyItMatters /
  recommendedAction / card.title / approve-button a11y pins, tip Home
  POS/Gmail connection-failure outlook, pilot-readiness one-tap gate, and
  purchase-authority recovery CTAs
- Leave Home greeting `restaurant.name` alone

## Inventing / bypass proof

- `"\u2003Chicken breast is projected to stock out before dinner.\u2003".trim() ===
  "Chicken breast is projected to stock out before dinner."`
  inventing equality for the message gate
- `Boolean("\u2003") === true` would force `t(statusKey)` under raw truthiness
  without soft-null
- ASCII C soft-null restores the why-it-matters / summary fallthrough

## Verification

- Focused `tests/homeStatusTopRiskAsciiC.test.ts` invent pins **66** assert
  call sites from source (31+13+10+9+3)
- Tip invent adapted (replace Leave `topRisk?.trim` with
  `normalizeHomeStatusTopRisk`): StatusNotice summary **63**, whyItMatters
  **62**, approval-title **58**; ApprovalsSection whyItMatters **62**,
  recommendedAction **60**, card.title **62**, approve-button a11y **70**
- `npm run typecheck` passed
- `npm test` **2047/2047** (tip #1977 recorded 2042; +5)
- `npm run security:static` / `security:backend` passed
- `npm run design:static` passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.
