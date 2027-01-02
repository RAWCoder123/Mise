# Soft-seq: Support subtitle restaurant.name ASCII C

Date: 2027-01-02 08:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1039** (MISE-005WE) onto tip **#1999**
`@ 5d011668` (`cursor/mise-activity-subtitle-restaurant-name-ascii-c-soft-seq-ready`).

Pins Support Settings subtitle restaurant interpolation through ASCII C helpers
so empty / Unicode-padded / control-bearing `restaurant.name` values soft-null
to localized `support.subtitle` instead of inventing a clean restaurant label
via Unicode `.trim()` or bypassing the intentional generic copy through the
prior always-interpolate-name row whenever a signed-in restaurant object
existed.

Preserves tip-owned Support URL / public app-config wiring already on tip
`app/settings/support.tsx` (draft #1039 predated that path); only the subtitle
restaurant.name gate is soft-seq'd.

## Scout notes

- Preferred alone-OK **#1039** remains alone-OK vs tip for the Support subtitle
  restaurant.name interpolation path (tip still used the raw
  `signedIn && restaurant ? t("support.subtitleRestaurant", { restaurant: restaurant.name })`
  gate). Soft conflict is tip invent leave-alone assertions that previously
  required the raw Support subtitle path in Activity / Memory / Autonomy /
  Home greeting invents, plus tip-owned Approvals card.title / Home greeting /
  Memory / Autonomy / Activity / Settings suppliers / Gmail / Daily Report pins
  that the alone-OK invent left as older raw paths.
- Skipped contested #972/#887, receive #670/#1108–#1109, and leave-alone approval
  pairing #1365/#1366.
- Tip already owns Activity subtitle, Memory subtitle, Autonomy subtitle /
  rule supplierName, Settings suppliers entry.supplierName / recipient-email,
  Settings/Gmail sender_email, Daily Report supplier / sales top / signal.line,
  and Home ASCII-C pins — preserved.
- Left Privacy / Count / Insights subtitle restaurant-name drafts alone for
  later tips.

## Tip adaptations

Soft-contested tip invent leave-alone adaptation:

- Tip Activity subtitle restaurant.name invent
  (`tests/activitySubtitleRestaurantNameAsciiC.test.ts`) previously left
  Support subtitle restaurant.name (#1039) alone. Adapted to preserve the new
  Support subtitle ASCII-C path (`normalizeSupportSubtitleRestaurantName` /
  `supportSubtitleRestaurantName`) and refuse the older alone-OK raw
  `signedIn && restaurant ? t("support.subtitleRestaurant", { restaurant: restaurant.name })`
  gate.
- Tip Memory subtitle restaurant.name invent
  (`tests/memorySubtitleRestaurantNameAsciiC.test.ts`) adapted the same way.
- Tip Autonomy subtitle restaurant.name invent
  (`tests/autonomySubtitleRestaurantNameAsciiC.test.ts`) adapted the same way.
- Tip Home greeting restaurant.name invent
  (`tests/homeGreetingRestaurantNameAsciiC.test.ts`) adapted the same way.

Focused invent expanded with tip soft-seq leave-alones for tip-owned Memory
subtitle / Autonomy subtitle / Activity subtitle / Autonomy rule supplierName /
Settings suppliers / Settings/Gmail sender / Daily Report / Home greeting /
ApprovalsSection card.title ASCII-C pins and contested line-label paths.

## Paths

- `services/domain/presentationSupportSubtitleRestaurantNameIdentity.ts`
- `app/settings/support.tsx`
- `tests/supportSubtitleRestaurantNameAsciiC.test.ts`
- `tests/activitySubtitleRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- `tests/memorySubtitleRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- `tests/autonomySubtitleRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- `tests/homeGreetingRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- `docs/automation-reports/2026-11-02-support-subtitle-restaurant-name-ascii-c.md`
  (alone-OK draft evidence retained)
- this report

## Inventing / bypass proof

- Signed-in restaurant object + `"\u2003"` name previously still chose
  `support.subtitleRestaurant` and interpolated blank-looking identity
- Signed-in restaurant object + `""` name same bypass of `support.subtitle`
- `"\u2003Luna Bistro\u2003".trim() === "Luna Bistro"` inventing equality
- ASCII C soft-null restores the localized `support.subtitle` fallback

## Verification

- Focused invent: **5/5** (`tests/supportSubtitleRestaurantNameAsciiC.test.ts`)
- Invent pins **110** assert call sites from source
- Tip invent adaptation: Activity subtitle pins **110** (was **106** on tip
  #1999; +4); Memory subtitle pins **110** (was **106** on tip #1999; +4);
  Autonomy subtitle pins **107** (was **103** on tip #1999; +4);
  Home greeting restaurant.name pins **110** (was **106** on tip #1999; +4)
- Tip invent unchanged: Settings/Gmail sender **94** / Daily Report supplier
  **90** / sales top **92** / signal.line **95** / Orders review **119** /
  notice **122** / RecommendationDecisionRow **126** / Create Task body **68** /
  Inventory hub **95** / Inventory detail item_name **89** / Inventory detail
  supplier_name **85** / Autonomy rule supplierName **76** / lowStock **67** /
  topRisk **67** / summary **64** / whyItMatters **63** / Approvals
  whyItMatters **63** / recommendedAction **61** / card.title **63** /
  approval-title **58** / approve-button **70** / missingData item **105** /
  SupplierDraftCard supplier_name **77** / Settings suppliers
  entry.supplierName **106** / recipient-email **82**
- Tip invent regression bundle **151/151** (tip #1999: 146; +5)
- `npm run typecheck` — passed
- `npm test` — **2158/2158** (tip #1999: 2153; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1039**. Suggested merge: … → **#1999** → this PR (close
draft **#1039** when it merges; do not also merge #1039).
