# Soft-seq: Autonomy subtitle restaurant.name ASCII C

Date: 2027-01-02 04:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1043** (MISE-005WI) onto tip **#1995**
`@ afaaf81e` (`cursor/mise-autonomy-rule-supplier-name-ascii-c-soft-seq-ready`).

Pins Autonomy Settings subtitle restaurant interpolation through ASCII C helpers
so empty / Unicode-padded / control-bearing `restaurant.name` values soft-null
to localized `autonomy.subtitle.none` instead of inventing a clean restaurant
label via Unicode `.trim()` or bypassing the intentional none copy through the
prior always-interpolate-name row whenever a restaurant object existed.

## Scout notes

- Preferred alone-OK **#1043** remains alone-OK vs tip aside from soft conflict
  on shared `app/settings/autonomy.tsx` (tip already owns Autonomy rule
  supplierName ASCII C) and tip invent leave-alone assertions that previously
  required the raw Autonomy subtitle path. Soft-seq preserves both Autonomy
  pins on the shared screen.
- Skipped contested #972/#887, receive #670/#1108–#1109, and leave-alone approval
  pairing #1365/#1366.
- Tip already owns Autonomy rule supplierName, Settings suppliers
  entry.supplierName / recipient-email, Daily Report supplier / sales top /
  signal.line, and Home ASCII-C pins — preserved.

## Tip adaptations

Soft-contested tip invent leave-alone adaptation:

- Tip Autonomy rule supplierName invent
  (`tests/autonomyRuleSupplierNameAsciiC.test.ts`) previously left Autonomy
  subtitle restaurant.name (#1043) alone. Adapted to preserve the new Autonomy
  subtitle ASCII-C path (`normalizeAutonomySubtitleRestaurantName` /
  `autonomySubtitleRestaurantName`) and refuse the older alone-OK raw
  `restaurant ? t("autonomy.subtitle", { restaurant: restaurant.name })` gate.
- Tip Home greeting restaurant.name invent
  (`tests/homeGreetingRestaurantNameAsciiC.test.ts`) adapted the same way.

Focused invent expanded with tip soft-seq leave-alones for tip-owned Autonomy
rule supplierName / Settings suppliers / Daily Report / Home greeting /
ApprovalsSection card.title ASCII-C pins and contested line-label paths.

## Paths

- `services/domain/presentationAutonomySubtitleRestaurantNameIdentity.ts`
- `app/settings/autonomy.tsx`
- `tests/autonomySubtitleRestaurantNameAsciiC.test.ts`
- `tests/autonomyRuleSupplierNameAsciiC.test.ts` (tip invent soft adaptation)
- `tests/homeGreetingRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- this report

## Inventing / bypass proof

- Restaurant object + `"\u2003"` name previously still chose `autonomy.subtitle`
  and interpolated blank-looking identity
- Restaurant object + `""` name same bypass of `autonomy.subtitle.none`
- `"\u2003Luna Bistro\u2003".trim() === "Luna Bistro"` inventing equality
- ASCII C soft-null restores the localized `autonomy.subtitle.none` fallback

## Verification

- Focused invent: **5/5** (`tests/autonomySubtitleRestaurantNameAsciiC.test.ts`)
- Invent pins **95** assert call sites from source
- Tip invent adaptation: Autonomy rule supplierName pins **76** (was **74** on
  tip #1995; +2); Home greeting restaurant.name pins **95** (was **92** on tip
  #1995; +3)
- Tip invent unchanged: Daily Report supplier **90** / sales top **92** /
  signal.line **95** / Orders review **119** / notice **122** /
  RecommendationDecisionRow **126** / Create Task body **68** / Inventory hub
  **95** / Inventory detail item_name **89** / Inventory detail supplier_name
  **85** / lowStock **67** / topRisk **67** / summary **64** / whyItMatters
  **63** / Approvals whyItMatters **63** / recommendedAction **61** /
  card.title **63** / approval-title **58** / approve-button **70** /
  missingData item **105** / SupplierDraftCard supplier_name **77** /
  Settings suppliers entry.supplierName **106** / recipient-email **80**
- Tip invent regression bundle **131/131** (tip #1995: 126; +5)
- `npm run typecheck` — passed
- `npm test` — **2138/2138** (tip #1995: 2133; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1043**. Suggested merge: … → **#1995** → this PR (close draft
**#1043** when it merges; do not also merge #1043).
