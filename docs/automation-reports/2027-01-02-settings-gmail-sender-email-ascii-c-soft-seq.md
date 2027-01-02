# Soft-seq: Settings/Gmail sender_email ASCII C

Date: 2027-01-02 05:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1019** (MISE-005VK) onto tip **#1996**
`@ aafd98b2` (`cursor/mise-autonomy-subtitle-restaurant-name-ascii-c-soft-seq-ready`).

Pins Settings/Gmail connection detail `sender_email` through ASCII C helpers so
empty / Unicode-padded / control-bearing sender mailboxes soft-null to localized
`settings.gmail.status.notConnected` instead of inventing a clean mailbox via
Unicode `.trim()` or bypassing that intentional copy through the prior `??` row.

## Scout notes

- Preferred alone-OK **#1019** remains alone-OK vs tip aside from soft conflict
  on shared `app/settings/gmail.tsx` (tip already owns Gmail return verification,
  soft-refresh fail-closed, and hub-unavailable chrome). Soft-seq preserves tip
  hub/return paths and routes only the ready-branch sender display through
  `normalizeGmailSenderEmail`.
- Skipped contested #972/#887, receive #670/#1108–#1109, leave-alone approval
  pairing #1365/#1366, and draft-email save/equality **#690**.
- Tip already owns Autonomy subtitle / rule supplierName, Settings suppliers
  entry.supplierName / recipient-email, Daily Report supplier / sales top /
  signal.line, and Home ASCII-C pins — preserved.
- Left Orders gmail connected-body sender (`orders.gmail.connected.fallbackSender`)
  alone for a later tip.

## Tip adaptations

Soft-contested tip invent leave-alone adaptation:

- Tip Settings suppliers recipient-email invent
  (`tests/suppliersSettingsRecipientEmailAsciiC.test.ts`) previously left
  Settings/Gmail sender identity as a sibling module only. Adapted to preserve
  the new Settings/Gmail sender ASCII-C path
  (`normalizeGmailSenderEmail(...) || t("settings.gmail.status.notConnected")`)
  and refuse the older alone-OK raw `??` gate, while still refusing to import
  the Gmail identity module into Settings suppliers.
- Tip Home greeting restaurant.name invent
  (`tests/homeGreetingRestaurantNameAsciiC.test.ts`) adapted the same way;
  Home still owns only the `home.alert.gmailSync.title` StatusNotice route into
  Settings/Gmail and does not share the Gmail sender identity module.

Focused invent expanded with tip soft-seq leave-alones for tip-owned Settings
suppliers / Autonomy subtitle / Autonomy rule supplierName / Daily Report /
Home greeting / Approvals card.title ASCII-C pins, tip hub-unavailable /
return-verification chrome on Settings/Gmail, and contested line-label paths.
Also leaves Memory / Activity subtitle restaurant.name alone (open #1042 /
#1041).

## Paths

- `services/domain/presentationGmailSenderEmailIdentity.ts`
- `app/settings/gmail.tsx`
- `tests/settingsGmailSenderEmailAsciiC.test.ts`
- `tests/suppliersSettingsRecipientEmailAsciiC.test.ts` (tip invent soft adaptation)
- `tests/homeGreetingRestaurantNameAsciiC.test.ts` (tip invent soft adaptation)
- this report

## Inventing / bypass proof

- `"\u2003" ?? FALLBACK === "\u2003"` previously bypassed
  `settings.gmail.status.notConnected`
- `"" ?? FALLBACK === ""` same `??` bypass
- `"\u2003orders@harbor.kitchen\u2003".trim() === "orders@harbor.kitchen"`
  inventing equality
- ASCII C soft-null restores the localized notConnected fallback on the
  ready-branch senderValue while hub-unavailable still uses
  `settings.gmail.detail.unavailable`

## Verification

- Focused invent: **5/5** (`tests/settingsGmailSenderEmailAsciiC.test.ts`)
- Invent pins **86** assert call sites from source
- Tip invent adaptation: Settings suppliers recipient-email pins **82** (was
  **80** on tip #1996; +2); Home greeting restaurant.name pins **98** (was
  **95** on tip #1996; +3)
- Tip invent unchanged: Daily Report supplier **90** / sales top **92** /
  signal.line **95** / Orders review **119** / notice **122** /
  RecommendationDecisionRow **126** / Create Task body **68** / Inventory hub
  **95** / Inventory detail item_name **89** / Inventory detail supplier_name
  **85** / Autonomy subtitle **95** / Autonomy rule supplierName **76** /
  lowStock **67** / topRisk **67** / summary **64** / whyItMatters **63** /
  Approvals whyItMatters **63** / recommendedAction **61** / card.title **63** /
  approval-title **58** / approve-button **70** / missingData item **105** /
  SupplierDraftCard supplier_name **77** / Settings suppliers entry.supplierName
  **106**
- Tip invent regression bundle **136/136** (tip #1996: 131; +5)
- `npm run typecheck` — passed
- `npm test` — **2143/2143** (tip #1996: 2138; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1019**. Suggested merge: … → **#1996** → this PR (close draft
**#1019** when it merges; do not also merge #1019).
