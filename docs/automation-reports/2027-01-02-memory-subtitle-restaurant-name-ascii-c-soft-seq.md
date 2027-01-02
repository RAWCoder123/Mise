# Soft-seq: Memory subtitle restaurant.name ASCII C

Date: 2027-01-02 06:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1042** (MISE-005WH) onto tip **#1997**
`@ 7191cd8f` (`cursor/mise-settings-gmail-sender-email-ascii-c-soft-seq-ready`).

Pins Restaurant Memory subtitle restaurant interpolation through ASCII C helpers
so empty / Unicode-padded / control-bearing `restaurant.name` values soft-null
to localized `memory.subtitle.none` instead of inventing a clean restaurant
label via Unicode `.trim()` or bypassing the intentional none copy through the
prior always-interpolate-name row whenever a restaurant object existed.

## Scout notes

- Preferred alone-OK **#1042** remains alone-OK vs tip for
  `app/more/restaurant-memory.tsx` (tip unchanged vs main on that path). Soft
  conflict is tip invent leave-alone assertions that previously required the raw
  Memory subtitle path in Autonomy subtitle / Home greeting / Settings/Gmail
  invents.
- Skipped contested #972/#887, receive #670/#1108–#1109, and leave-alone approval
  pairing #1365/#1366.
- Tip already owns Settings/Gmail sender_email, Autonomy subtitle / rule
  supplierName, Settings suppliers entry.supplierName / recipient-email, Daily
  Report supplier / sales top / signal.line, and Home ASCII-C pins — preserved.
- Left Activity History subtitle restaurant.name (#1041) alone for a later tip.

## Tip adaptations

Soft-contested tip invent leave-alone adaptation:

- Tip Autonomy subtitle restaurant.name invent
  (`tests/autonomySubtitleRestaurantNameAsciiC.test.ts`) previously left Memory
  subtitle restaurant.name (#1042) alone. Adapted to preserve the new Memory
  subtitle ASCII-C path (`normalizeMemorySubtitleRestaurantName` /
  `memorySubtitleRestaurantName`) and refuse the older alone-OK raw
  `restaurant ? t("memory.subtitle", { restaurant: restaurant.name })` gate.
- Tip Home greeting restaurant.name invent
  (`tests/homeGreetingRestaurantNameAsciiC.test.ts`) adapted the same way.
- Tip Settings/Gmail sender_email invent
  (`tests/settingsGmailSenderEmailAsciiC.test.ts`) adapted the same way; Gmail
  still does not share the Memory identity module.

Focused invent expanded with tip soft-seq leave-alones for tip-owned Autonomy
subtitle / Autonomy rule supplierName / Settings suppliers / Settings/Gmail
sender / Daily Report / Home greeting / ApprovalsSection card.title ASCII-C
pins and contested line-label paths.

## Paths

- `services/domain/presentationMemorySubtitleRestaurantNameIdentity.ts`
- `app/more/restaurant-memory.tsx`
- `tests/memorySubtitleRestaurantNameAsciiC.test.ts`
- `tests/autonomySubtitleRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- `tests/homeGreetingRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- `tests/settingsGmailSenderEmailAsciiC.test.ts` (tip invent soft adaptation)
- this report

## Inventing / bypass proof

- Restaurant object + `"\u2003"` name previously still chose `memory.subtitle`
  and interpolated blank-looking identity
- Restaurant object + `""` name same bypass of `memory.subtitle.none`
- `"\u2003Luna Bistro\u2003".trim() === "Luna Bistro"` inventing equality
- ASCII C soft-null restores the localized `memory.subtitle.none` fallback

## Verification

- Focused invent: **5/5** (`tests/memorySubtitleRestaurantNameAsciiC.test.ts`)
- Invent pins **102** assert call sites from source
- Tip invent adaptation: Autonomy subtitle pins **99** (was **95** on tip
  #1997; +4); Home greeting restaurant.name pins **102** (was **98** on tip
  #1997; +4); Settings/Gmail sender_email pins **90** (was **86** on tip #1997;
  +4)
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
- Tip invent regression bundle **141/141** (tip #1997: 136; +5)
- `npm run typecheck` — passed
- `npm test` — **2148/2148** (tip #1997: 2143; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1042**. Suggested merge: … → **#1997** → this PR (close draft
**#1042** when it merges; do not also merge #1042).
