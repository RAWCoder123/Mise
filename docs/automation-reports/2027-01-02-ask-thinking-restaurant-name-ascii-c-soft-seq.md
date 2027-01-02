# Soft-seq: Ask Mise thinkingSteps restaurant.name ASCII C

Date: 2027-01-02 14:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1210** (MISE-005AAY) onto tip **#2005**
`@ 711e8079` (`cursor/mise-ask-greeting-restaurant-name-ascii-c-soft-seq-ready`).

Pins Ask Mise thinkingSteps `restaurant.name` through ASCII C helpers so empty /
Unicode-padded / control-bearing restaurant names soft-null to localized
`ask.thinking.restaurant.none` instead of inventing a clean restaurant identity
via Unicode `.trim()` or interpolating a blank-looking restaurant into
`ask.thinking.restaurant`.

## Scout notes

- Preferred alone-OK **#1210** remains alone-OK vs tip for the Ask Mise
  thinkingSteps gate (tip still raw
  `restaurantName: restaurant.name` /
  `t("ask.thinking.restaurant", { restaurant: input.restaurantName })` after
  #2005 pinned Ask Mise greeting restaurant.name). Soft conflict is draft
  #1210 leave-alones that still expected raw Ask Mise greeting.body /
  Home / Autonomy restaurant-name paths and absent greeting / Home greeting
  identity modules while tip already owns those ASCII-C gates.
- Tip `services/ai/askMise.ts` has grown past the draft baseline (purchase
  evidence + pilot readiness in `buildThinkingSteps`); the soft-seq ports only
  the thinkingSteps restaurant-name pin onto the tip shape.
- Skipped contested #972/#887, receive #670/#1108–#1109, and leave-alone
  approval pairing #1365/#1366; left draft-email save/equality **#690** alone
  while tip owns recipient-email / Gmail sender display.
- Tip already owns Ask Mise greeting restaurant.name, Insights subtitle
  restaurant.name + cuisine_type, Inventory Count / Privacy / Support /
  Memory / Activity / Autonomy subtitle restaurant.name, Home greeting,
  Settings/Gmail sender_email, Autonomy rule supplierName, Settings suppliers
  entry.supplierName / recipient-email, Daily Report supplier / sales top /
  signal.line, and Home ApprovalsSection card.title — preserved.
- Left Settings profile restaurant name (#1021), Sales Import hero (#1022),
  Today title (#968), branding initials (#967), Settings workspace cuisine
  (#1023), Ask Mise briefing.lead restaurant.name (#1211), and team subtitle
  restaurant.name alone.

## Tip adaptations

- No tip invent leave-alone adaptations required for sibling AsciiC invents:
  none currently require raw `restaurantName: restaurant.name` /
  `ask.thinking.restaurant` in `services/ai/askMise.ts`.
- Focused Ask Mise thinking invent expanded with tip soft-seq leave-alones for
  tip-owned Ask Mise greeting / Home / Autonomy / Memory / Activity / Support /
  Privacy / Inventory Count / Insights subtitle restaurant.name + cuisine
  ASCII-C pins and Home ApprovalsSection card.title. Draft raw leave-alones and
  absent greeting / Home greeting identity filePresence gates adapted
  accordingly.

## Paths

- `services/domain/presentationAskMiseThinkingRestaurantNameIdentity.ts`
- `services/ai/askMise.ts`
- `i18n/catalog.ts`
- `tests/askMiseThinkingRestaurantNameAsciiC.test.ts`
- `docs/automation-reports/2026-11-09-ask-mise-thinking-restaurant-name-ascii-c.md`
- this report

## Inventing / bypass proof

- Prior always-interpolate path still rendered `ask.thinking.restaurant` when a
  restaurant object existed with Unicode-only-space or empty `name`
- `"\u2003Luna Bistro\u2003".trim() === "Luna Bistro"` inventing equality
- ASCII C soft-null restores localized `ask.thinking.restaurant.none`

## Verification

- Focused invent: **1/1** (`tests/askMiseThinkingRestaurantNameAsciiC.test.ts`)
- Invent pins **106** assert call sites from source
- Tip invent adaptations: none required (no tip invent leave-alone required raw
  thinkingSteps restaurant.name); tip invent pin counts unchanged vs tip #2005
- Tip invent regression bundle **177/177** (tip #2005: 176; +1)
- `npm run typecheck` — passed
- `npm test` — **2184/2184** (tip #2005: 2183; +1)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1210**. Suggested merge: … → **#2005** → this PR (close draft
**#1210** when it merges; do not also merge #1210).
