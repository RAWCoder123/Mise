# Soft-seq: Ask Mise briefing.lead restaurant.name ASCII C

Date: 2027-01-02

## Summary

Soft-seq ready cut of alone-OK draft **#1211** (MISE-005AAZ) onto tip **#2006**
`@ 867ba877`. Soft-null empty / Unicode-padded / control-bearing
`restaurant.name` values before interpolating into
`ask.answer.briefing.lead`, falling through to localized
`ask.answer.briefing.lead.none` instead of inventing a clean restaurant
identity via Unicode `.trim()` or rendering blank-looking lead copy.

## Tip adaptations

- Tip `services/ai/askMise.ts` already owns thinkingSteps restaurant-name pin
  (#2006) plus purchase evidence / pilot readiness in `buildThinkingSteps`;
  this cut ports only the briefing.lead restaurant-name pin onto that tip
  shape.
- Tip invent leave-alone adaptations for tip-owned Ask Mise greeting / Home /
  Autonomy / Memory / Activity / Support / Privacy / Inventory Count /
  Insights subtitle restaurant.name + cuisine ASCII-C pins and Home
  ApprovalsSection card.title.
- Tip invent #2006 leave-alone that previously required raw briefing.lead was
  adapted to the soft-seq briefing pin (runtime + source gates).
- Left Settings profile (#1021), Sales Import (#1022), Today title (#968),
  branding initials (#967), Settings workspace cuisine (#1023), Ask Mise
  greeting firstName (#961), and team subtitle alone.

## Verification

- Focused invent **1/1**; invent pins **113** assert call sites counted from
  source
- Tip invent regression **178/178** (tip #2006: 177; +1)
- `npm run typecheck` passed
- `npm test` **2185/2185** (tip #2006: 2184; +1)
- `npm run security:static` + `security:backend` + `design:static` passed

## Merge

Suggested: … → **#2006** → this PR. Close draft **#1211** when this merges; do
not also merge #1211.

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.
