# Soft-seq: Activity subtitle restaurant.name ASCII C

Date: 2027-01-02 07:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1041** (MISE-005WG) onto tip **#1998**
`@ 2ecbc272` (`cursor/mise-memory-subtitle-restaurant-name-ascii-c-soft-seq-ready`).

Pins Activity History subtitle restaurant interpolation through ASCII C helpers
so empty / Unicode-padded / control-bearing `restaurant.name` values soft-null
to localized `activity.subtitle.none` instead of inventing a clean restaurant
label via Unicode `.trim()` or bypassing the intentional none copy through the
prior always-interpolate-name row whenever a restaurant object existed.

## Scout notes

- Preferred alone-OK **#1041** remains alone-OK vs tip for `app/more/activity.tsx`
  (tip unchanged vs main on that path). Soft conflict is tip invent leave-alone
  assertions that previously required the raw Activity subtitle path in Memory
  subtitle / Autonomy subtitle / Home greeting / Settings/Gmail invents.
- Skipped contested #972/#887, receive #670/#1108–#1109, and leave-alone approval
  pairing #1365/#1366.
- Tip already owns Memory subtitle, Autonomy subtitle / rule supplierName,
  Settings suppliers entry.supplierName / recipient-email, Settings/Gmail
  sender_email, Daily Report supplier / sales top / signal.line, and Home
  ASCII-C pins — preserved.
- Left Support / Privacy / Count / Insights subtitle restaurant-name drafts
  alone for later tips.

## Tip adaptations

Soft-contested tip invent leave-alone adaptation:

- Tip Memory subtitle restaurant.name invent
  (`tests/memorySubtitleRestaurantNameAsciiC.test.ts`) previously left Activity
  subtitle restaurant.name (#1041) alone. Adapted to preserve the new Activity
  subtitle ASCII-C path (`normalizeActivitySubtitleRestaurantName` /
  `activitySubtitleRestaurantName`) and refuse the older alone-OK raw
  `restaurant ? t("activity.subtitle", { restaurant: restaurant.name })` gate.
- Tip Autonomy subtitle restaurant.name invent
  (`tests/autonomySubtitleRestaurantNameAsciiC.test.ts`) adapted the same way.
- Tip Home greeting restaurant.name invent
  (`tests/homeGreetingRestaurantNameAsciiC.test.ts`) adapted the same way.
- Tip Settings/Gmail sender_email invent
  (`tests/settingsGmailSenderEmailAsciiC.test.ts`) adapted the same way; Gmail
  still does not share the Activity identity module.

Focused invent expanded with tip soft-seq leave-alones for tip-owned Memory
subtitle / Autonomy subtitle / Autonomy rule supplierName / Settings suppliers /
Settings/Gmail sender / Daily Report / Home greeting / ApprovalsSection
card.title ASCII-C pins and contested line-label paths.

## Paths

- `services/domain/presentationActivitySubtitleRestaurantNameIdentity.ts`
- `app/more/activity.tsx`
- `tests/activitySubtitleRestaurantNameAsciiC.test.ts`
- `tests/memorySubtitleRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- `tests/autonomySubtitleRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- `tests/homeGreetingRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- `tests/settingsGmailSenderEmailAsciiC.test.ts` (tip invent soft adaptation)
- this report

## Inventing / bypass proof

- Restaurant object + `"\u2003"` name previously still chose `activity.subtitle`
  and interpolated blank-looking identity
- Restaurant object + `""` name same bypass of `activity.subtitle.none`
- `"\u2003Luna Bistro\u2003".trim() === "Luna Bistro"` inventing equality
- ASCII C soft-null restores the localized `activity.subtitle.none` fallback

## Verification

- Focused invent: **5/5** (`tests/activitySubtitleRestaurantNameAsciiC.test.ts`)
- Invent pins **106** assert call sites from source
- Tip invent adaptation: Memory subtitle pins **106** (was **102** on tip
  #1998; +4); Autonomy subtitle pins **103** (was **99** on tip #1998; +4);
  Home greeting restaurant.name pins **106** (was **102** on tip #1998; +4);
  Settings/Gmail sender_email pins **94** (was **90** on tip #1998; +4)
- Tip invent unchanged: Daily Report supplier **90** / sales top **92** /
  signal.line **95** / Orders review **119** / notice **122** /
  RecommendationDecisionRow **126** / Create Task body **68** / Inventory hub
  **95** / Inventory detail item_name **89** / Inventory detail supplier_name
  **85** / Autonomy rule supplierName **76** / lowStock **67** / topRisk **67** /
  summary **64** / whyItMatters **63** / Approvals whyItMatters **63** /
  recommendedAction **61** / card.title **63** / approval-title **58** /
  approve-button **70** / missingData item **105** / SupplierDraftCard
  supplier_name **77** / Settings suppliers entry.supplierName **106** /
  recipient-email **82**
- Tip invent regression bundle **146/146** (tip #1998: 141; +5)
- `npm run typecheck` — passed
- `npm test` — **2153/2153** (tip #1998: 2148; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1041**. Suggested merge: … → **#1998** → this PR (close draft
**#1041** when it merges; do not also merge #1041).
