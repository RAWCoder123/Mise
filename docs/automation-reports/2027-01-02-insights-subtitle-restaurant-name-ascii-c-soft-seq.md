# Soft-seq: Insights subtitle restaurant.name ASCII C

Date: 2027-01-02 11:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1037** (MISE-005WC) onto tip **#2002**
`@ a5435889` (`cursor/mise-inventory-count-subtitle-restaurant-name-ascii-c-soft-seq-ready`).

Pins Insights hub subtitle restaurant interpolation through ASCII C helpers so
empty / Unicode-padded / control-bearing `restaurant.name` values soft-null to
localized `insights.subtitle` instead of inventing a clean restaurant label via
Unicode `.trim()` or bypassing the intentional generic copy through the prior
always-interpolate-name row whenever a restaurant object existed.

## Scout notes

- Preferred alone-OK **#1037** remains alone-OK vs tip for
  `app/(tabs)/insights.tsx` Insights hub subtitle gate (tip still raw
  `restaurant ? t("insights.subtitleRestaurantStyle", { restaurant: restaurant.name, style }) : t("insights.subtitle")`).
  Soft conflict is tip invent leave-alone assertions that previously required
  the raw Insights subtitle path in Inventory Count / Privacy / Support /
  Memory / Activity / Autonomy / Home greeting invents.
- Skipped contested #972/#887, receive #670/#1108–#1109, and leave-alone
  approval pairing #1365/#1366; left draft-email save/equality **#690** alone
  while tip owns recipient-email / Gmail sender display.
- Tip already owns Inventory Count / Privacy / Support / Memory / Activity /
  Autonomy subtitle restaurant.name, Home greeting, Settings/Gmail
  sender_email, Autonomy rule supplierName, Settings suppliers
  entry.supplierName / recipient-email, Daily Report supplier / sales top /
  signal.line, and Home ApprovalsSection card.title — preserved.

## Tip adaptations

Soft-contested tip invent leave-alone adaptation:

- Tip Inventory Count / Privacy / Support / Memory / Activity / Autonomy /
  Home greeting invents previously left Insights hub subtitle restaurant.name
  (#1037) alone. Adapted to preserve the new Insights subtitle ASCII-C path
  (`normalizeInsightsSubtitleRestaurantName` / `insightsSubtitleRestaurantName`)
  and refuse the older alone-OK raw
  `restaurant ? t("insights.subtitleRestaurantStyle", { restaurant: restaurant.name })`
  gate.

Focused invent expanded with tip soft-seq leave-alones for tip-owned Inventory
Count / Privacy / Support / Memory / Activity / Autonomy subtitle / Autonomy
rule supplierName / Settings suppliers / Settings/Gmail sender / Daily Report /
Home greeting / ApprovalsSection card.title ASCII-C pins and contested
line-label paths. Draft Home Approvals `{card.title}` leave-alone adapted to tip
`normalizeHomeApprovalsCardTitle`.

## Paths

- `services/domain/presentationInsightsSubtitleRestaurantNameIdentity.ts`
- `app/(tabs)/insights.tsx`
- `tests/insightsSubtitleRestaurantNameAsciiC.test.ts`
- `tests/inventoryCountSubtitleRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- `tests/privacySubtitleRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- `tests/supportSubtitleRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- `tests/activitySubtitleRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- `tests/memorySubtitleRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- `tests/autonomySubtitleRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- `tests/homeGreetingRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- `docs/automation-reports/2026-11-02-insights-subtitle-restaurant-name-ascii-c.md`
- this report

## Inventing / bypass proof

- Restaurant object + `"\u2003"` name previously still chose
  `insights.subtitleRestaurantStyle` and interpolated blank-looking identity
- Restaurant object + `""` name same bypass of `insights.subtitle`
- `"\u2003Luna Bistro\u2003".trim() === "Luna Bistro"` inventing equality
- ASCII C soft-null restores the localized `insights.subtitle` fallback

## Verification

- Focused invent: **5/5** (`tests/insightsSubtitleRestaurantNameAsciiC.test.ts`)
- Invent pins **129** assert call sites from source
- Tip invent adaptation: Inventory Count pins **126** (was **122** on tip
  #2002; +4); Privacy / Support / Activity / Memory / Home greeting pins
  **122** (was **118** on tip #2002; +4); Autonomy subtitle pins **119**
  (was **115** on tip #2002; +4)
- Tip invent unchanged: Settings/Gmail sender **94** / Daily Report supplier
  **90** / sales top **92** / signal.line **95** / Orders review **119** /
  notice **122** / RecommendationDecisionRow **126** / Create Task body **68** /
  Inventory hub **95** / Inventory detail item_name **89** / Inventory detail
  supplier_name **85** / Autonomy rule supplierName **76** / lowStock **67** /
  topRisk **67** / summary **64** / whyItMatters **63** / Approvals whyItMatters
  **63** / recommendedAction **61** / card.title **63** / approval-title **58** /
  approve-button **70** / missingData item **105** / SupplierDraftCard
  supplier_name **77** / Settings suppliers entry.supplierName **106** /
  recipient-email **82**
- Tip invent regression bundle **166/166** (tip #2002: 161; +5)
- `npm run typecheck` — passed
- `npm test` — **2173/2173** (tip #2002: 2168; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1037**. Suggested merge: … → **#2002** → this PR (close draft
**#1037** when it merges; do not also merge #1037).
