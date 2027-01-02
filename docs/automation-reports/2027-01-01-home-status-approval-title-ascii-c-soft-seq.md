# Soft-seq: pin Home StatusNotice approval titles to ASCII C

Date: 2027-01-01  
Branch: `cursor/mise-home-status-approval-title-ascii-c-soft-seq-ready`  
Supersedes: draft **#1011** (MISE-005VC)  
Stacked on tip: **#1974** @ `f8be39f6`

## Problem

Home restaurant-status `StatusNotice` used `primaryApproval?.title || t(statusKey)`.
A Unicode-only-space title is raw-truthy while `.trim()` empties it, so the
intentional localized status fallback (`home.status.attention_needed` /
`home.status.at_risk`) was bypassed and the notice could render a blank
headline. Unicode `.trim()` on padded titles would also invent a clean display
identity.

## Changes

- Add `services/domain/homeStatusApprovalTitleIdentity.ts` (ASCII C single-line
  prep; soft-null on empty / Unicode-padded / controls)
- Route StatusNotice approval-title selection through
  `normalizeHomeStatusApprovalTitle` so unsafe titles fall through to
  `t(statusKey)` after tip POS/Gmail connection-failure titles
- Soft-seq tip adaptations: preserve stacked ApprovalsSection whyItMatters /
  recommendedAction / card.title / approve-button a11y pins, tip Home POS/Gmail
  connection-failure outlook, pilot-readiness one-tap gate, and
  purchase-authority recovery CTAs
- Leave StatusNotice `primaryApproval?.whyItMatters` message pass-through and
  `topRisk?.trim()` alone

## Inventing / bypass proof

- `Boolean("\u2003") === true` bypasses `|| t(statusKey)`
- `"\u2003Approve chicken reorder\u2003".trim() === "Approve chicken reorder"`
- ASCII C soft-null restores the localized status headline

## Verification

- Focused `tests/homeStatusApprovalTitleAsciiC.test.ts` (57 assert call sites
  from source: 22+5+8+13+9)
- Tip invent adapted while keeping 61 assert sites for whyItMatters
  (33+11+10+4+3), 60 for recommendedAction (32+11+10+4+3), 62 for card.title
  (33+13+9+4+3), and 70 for approve-button a11y (37+13+9+8+3)
- `npm run typecheck`
- `npm test`
- `npm run security:static` / `security:backend`
- `npm run design:static`

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.
