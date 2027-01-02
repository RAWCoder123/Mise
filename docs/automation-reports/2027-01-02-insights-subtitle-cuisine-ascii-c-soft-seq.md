# Soft-seq: Insights subtitle cuisine_type ASCII C

Date: 2027-01-02 12:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1029** (MISE-005VU) onto tip **#2003**
`@ 35769145` (`cursor/mise-insights-subtitle-restaurant-name-ascii-c-soft-seq-ready`).

Pins Insights hub subtitle cuisine style selection through ASCII C helpers so
empty / Unicode-padded / control-bearing `restaurant.cuisine_type` values
soft-null to localized `settings.profile.cuisineFallback` when `serviceLabel`
is absent, instead of inventing a clean cuisine label via Unicode `.trim()` or
bypassing that intentional fallback through the prior
`serviceLabel ?? restaurant.cuisine_type ?? …` row.

## Scout notes

- Preferred alone-OK **#1029** remains alone-OK vs tip for Insights hub
  subtitle cuisine gate (tip still raw
  `serviceLabel ?? restaurant.cuisine_type ?? t("settings.profile.cuisineFallback")`
  after #2003 pinned only the restaurant.name half of the same subtitle). Soft
  conflict is tip invent leave-alone assertions in Insights restaurant.name
  invent that previously required the raw cuisine `??` path, plus draft #1029's
  leave-alone that still expected raw `restaurant: restaurant.name` while tip
  already owns `insightsSubtitleRestaurantName`.
- Skipped contested #972/#887, receive #670/#1108–#1109, and leave-alone
  approval pairing #1365/#1366; left draft-email save/equality **#690** alone
  while tip owns recipient-email / Gmail sender display.
- Tip already owns Insights subtitle restaurant.name, Inventory Count / Privacy /
  Support / Memory / Activity / Autonomy subtitle restaurant.name, Home greeting,
  Settings/Gmail sender_email, Autonomy rule supplierName, Settings suppliers
  entry.supplierName / recipient-email, Daily Report supplier / sales top /
  signal.line, and Home ApprovalsSection card.title — preserved.
- Left Insights profile restaurant-name chip (#969), Insights profile cuisine
  chip (#970), Settings workspace cuisine meta (#1023), Settings profile
  restaurant name (#1021), Sales Import hero (#1022), Today title (#968), and
  branding initials (#967) alone.

## Tip adaptations

Soft-contested tip invent leave-alone adaptation:

- Tip Insights subtitle restaurant.name invent (#2003 / soft-seq of #1037)
  previously left Insights subtitle cuisine_type (#1029) alone. Adapted to
  preserve the new cuisine ASCII-C path
  (`normalizeInsightsSubtitleCuisine(restaurant.cuisine_type)`) and refuse the
  older alone-OK raw
  `serviceLabel ?? restaurant.cuisine_type ?? t("settings.profile.cuisineFallback")`
  gate.
- Focused cuisine invent expanded with tip soft-seq leave-alones for tip-owned
  Insights subtitle restaurant.name and sibling subtitle / Home greeting ASCII-C
  pins. Draft `restaurant: restaurant.name` leave-alone adapted to tip
  `insightsSubtitleRestaurantName`.

## Paths

- `services/domain/presentationInsightsSubtitleCuisineIdentity.ts`
- `app/(tabs)/insights.tsx`
- `tests/insightsSubtitleCuisineAsciiC.test.ts`
- `tests/insightsSubtitleRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- `docs/automation-reports/2026-11-02-insights-subtitle-cuisine-ascii-c.md`
- this report

## Inventing / bypass proof

- `("\u2003" ?? FALLBACK) === "\u2003"` bypasses `?? t("settings.profile.cuisineFallback")`
- `("" ?? FALLBACK) === ""` same bypass
- `"\u2003Coastal Seafood\u2003".trim() === "Coastal Seafood"` inventing equality
- ASCII C soft-null restores the localized cuisineFallback

## Verification

- Focused invent: **5/5** (`tests/insightsSubtitleCuisineAsciiC.test.ts`)
- Invent pins **90** assert call sites from source
- Tip invent adaptation: Insights restaurant.name pins **131** (was **129** on
  tip #2003; +2)
- Tip invent unchanged: Inventory Count **126** / Privacy / Support / Activity /
  Memory / Home greeting **122** / Autonomy subtitle **119** / Settings/Gmail
  sender **94** / Daily Report supplier **90** / sales top **92** / signal.line
  **95** / Orders review **119** / notice **122** / RecommendationDecisionRow
  **126** / Create Task body **68** / Inventory hub **95** / Inventory detail
  item_name **89** / Inventory detail supplier_name **85** / Autonomy rule
  supplierName **76** / lowStock **67** / topRisk **67** / summary **64** /
  whyItMatters **63** / Approvals whyItMatters **63** / recommendedAction **61** /
  card.title **63** / approval-title **58** / approve-button **70** / missingData
  item **105** / SupplierDraftCard supplier_name **77** / Settings suppliers
  entry.supplierName **106** / recipient-email **82**
- Tip invent regression bundle **171/171** (tip #2003: 166; +5)
- `npm run typecheck` — passed
- `npm test` — **2178/2178** (tip #2003: 2173; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1029**. Suggested merge: … → **#2003** → this PR (close draft
**#1029** when it merges; do not also merge #1029).
