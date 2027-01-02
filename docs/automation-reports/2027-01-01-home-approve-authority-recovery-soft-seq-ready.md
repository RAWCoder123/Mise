# Soft-seq ready cut: Home / Orders purchase-authority recovery

Date: 2027-01-01  
Baseline tip: `#1969` `cursor/mise-home-pos-connection-failure-soft-seq-ready`  
Supersedes drafts: `#296` (Orders recovery CTAs), `#298` (Home one-tap authority recovery)

## Problem

Fail-closed purchase-authority blockers already disabled Approve on Orders and
returned typed codes, but operators had no deep-link recovery from the blocked
row. Home one-tap approve collapsed every authority failure into a generic
`home.approvals.approveError`, so the same blockers that Orders could name were
invisible on Home.

## Soft-seq changes

- Add `resolvePurchaseAuthorityBlockerRecovery` mapping blocker codes to existing
  count, inventory item, POS, mapping, recipe, supplier, and orders surfaces.
- Orders `RecommendationDecisionRow` renders recovery CTAs under each visible
  blocker without changing server authority.
- Home ApprovalsSection persists per-card authority results, shows the same
  blocker panel + recovery CTAs, and disables only the blocked one-tap Approve.
- Preserve tip pilot-readiness one-tap gate and readiness error copy; authority
  handling sits beside readiness, not instead of it.
- Preserve tip Home POS / Gmail connection-failure outlook and soft-contested tip
  stack through `#1969`.
- EN / ES / zh-Hans recovery labels under `orders.authority.recovery.*`.

## Non-goals

- No migrations, RPC changes, or client table DML.
- Does not invent operational facts or alter purchase approval authority.
- Does not re-cut contested receive `#670` / `#1108`–`#1109` or leave-alone
  approval pairing `#1365` / `#1366`.

## Verification

- Invent assertion call sites counted from source: **32** across the three invent
  tests (domain recovery 11 + Orders UI 9 + Home UI 12).
- `npm run typecheck`: passed
- Focused `purchaseAuthority` + `purchaseAuthorityUi`: 11/11
- `npm test`: **2007**/2007 (tip `#1969` recorded 2004; +3 invent tests)
- `npm run security:static`: passed
- `npm run security:backend`: passed
- `npm run design:static`: passed
