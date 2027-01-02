# Soft-seq: Ask Mise greeting restaurant.name ASCII C

Date: 2027-01-02 13:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1045** (MISE-005WK) onto tip **#2004**
`@ 17e81d5d` (`cursor/mise-insights-subtitle-cuisine-ascii-c-soft-seq-ready`).

Pins Ask Mise greeting `restaurant.name` through ASCII C helpers so empty /
Unicode-padded / control-bearing restaurant names soft-null to localized
`ask.greeting.body.none` instead of inventing a clean restaurant identity via
Unicode `.trim()` or interpolating a blank-looking restaurant into
`ask.greeting.body`.

## Scout notes

- Preferred alone-OK **#1045** remains alone-OK vs tip for the Ask Mise greeting
  body gate (tip still raw `t("ask.greeting.body", { restaurant: restaurant.name })`
  after #2004 pinned Insights subtitle cuisine_type). Soft conflict is tip invent
  leave-alone assertions across Home / Autonomy / Memory / Activity / Support /
  Privacy / Inventory Count / Insights invents that previously required raw
  `restaurant: restaurant.name` in `app/ask-mise.tsx`, plus draft #1045 leave-alones
  that still expected raw Home/Autonomy/Memory/Activity/Support/Privacy/Count/
  Insights subtitle paths while tip already owns those ASCII-C gates.
- Skipped contested #972/#887, receive #670/#1108–#1109, and leave-alone approval
  pairing #1365/#1366; left draft-email save/equality **#690** alone while tip
  owns recipient-email / Gmail sender display.
- Tip already owns Insights subtitle restaurant.name + cuisine_type, Inventory
  Count / Privacy / Support / Memory / Activity / Autonomy subtitle
  restaurant.name, Home greeting, Settings/Gmail sender_email, Autonomy rule
  supplierName, Settings suppliers entry.supplierName / recipient-email, Daily
  Report supplier / sales top / signal.line, and Home ApprovalsSection
  card.title — preserved.
- Left Settings profile restaurant name (#1021), Sales Import hero (#1022),
  Today title (#968), branding initials (#967), Settings workspace cuisine
  (#1023), Ask Mise thinkingSteps restaurant.name (#1210), Ask Mise
  briefing.lead restaurant.name (#1211), and team subtitle restaurant.name alone.

## Tip adaptations

Soft-contested tip invent leave-alone adaptation:

- Tip invents that previously left Ask Mise `restaurant: restaurant.name` alone
  now preserve the new greeting ASCII-C path
  (`normalizeAskMiseGreetingRestaurantName` /
  `askGreetingRestaurantName ? t("ask.greeting.body") : t("ask.greeting.body.none")`)
  and refuse the older alone-OK raw
  `t("ask.greeting.body", { restaurant: restaurant.name })` gate.
- Focused Ask Mise greeting invent expanded with tip soft-seq leave-alones for
  tip-owned Home / Autonomy / Memory / Activity / Support / Privacy / Inventory
  Count / Insights subtitle restaurant.name + cuisine ASCII-C pins and Home
  ApprovalsSection card.title. Draft raw leave-alones adapted accordingly.

## Paths

- `services/domain/presentationAskMiseGreetingRestaurantNameIdentity.ts`
- `app/ask-mise.tsx`
- `i18n/catalog.ts`
- `tests/askMiseGreetingRestaurantNameAsciiC.test.ts`
- tip invent soft adaptations:
  - `tests/homeGreetingRestaurantNameAsciiC.test.ts`
  - `tests/autonomySubtitleRestaurantNameAsciiC.test.ts`
  - `tests/memorySubtitleRestaurantNameAsciiC.test.ts`
  - `tests/activitySubtitleRestaurantNameAsciiC.test.ts`
  - `tests/supportSubtitleRestaurantNameAsciiC.test.ts`
  - `tests/privacySubtitleRestaurantNameAsciiC.test.ts`
  - `tests/inventoryCountSubtitleRestaurantNameAsciiC.test.ts`
  - `tests/insightsSubtitleRestaurantNameAsciiC.test.ts`
  - `tests/insightsSubtitleCuisineAsciiC.test.ts`
- `docs/automation-reports/2026-11-02-ask-greeting-restaurant-name-ascii-c.md`
- this report

## Inventing / bypass proof

- Prior always-interpolate path still rendered `ask.greeting.body` when a
  restaurant object existed with Unicode-only-space or empty `name`
- `"\u2003Luna Bistro\u2003".trim() === "Luna Bistro"` inventing equality
- ASCII C soft-null restores localized `ask.greeting.body.none`

## Verification

- Focused invent: **5/5** (`tests/askMiseGreetingRestaurantNameAsciiC.test.ts`)
- Invent pins **80** assert call sites from source
- Tip invent adaptations (+2 pins each): Insights cuisine **92** (was 90) /
  Insights restaurant.name **133** (was 131) / Inventory Count **128** (was 126) /
  Privacy / Support / Activity / Memory / Home greeting **124** (was 122) /
  Autonomy subtitle **121** (was 119)
- Tip invent unchanged: Settings/Gmail sender **94** / Daily Report supplier **90** /
  sales top **92** / signal.line **95** / Orders review **119** / notice **122** /
  RecommendationDecisionRow **126** / Create Task body **68** / Inventory hub **95** /
  Inventory detail item_name **89** / Inventory detail supplier_name **85** /
  Autonomy rule supplierName **76** / lowStock **67** / topRisk **67** /
  summary **64** / whyItMatters **63** / Approvals whyItMatters **63** /
  recommendedAction **61** / card.title **63** / approval-title **58** /
  approve-button **70** / missingData item **105** / SupplierDraftCard
  supplier_name **77** / Settings suppliers entry.supplierName **106** /
  recipient-email **82**
- Tip invent regression bundle **176/176** (tip #2004: 171; +5)
- `npm run typecheck` — passed
- `npm test` — **2183/2183** (tip #2004: 2178; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1045**. Suggested merge: … → **#2004** → this PR (close draft
**#1045** when it merges; do not also merge #1045).
