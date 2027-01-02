# Soft-seq: Settings suppliers recipient-email ASCII C

Date: 2027-01-02 02:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1032** (MISE-005VX) onto tip **#1993**
`@ d745469c` (`cursor/mise-settings-suppliers-entry-supplier-name-ascii-c-soft-seq-ready`).

Pins Settings → Suppliers stored recipient-email configured-count, Ready /
needsEmail badge + icon tone, and read-only notConfigured display + a11y through
ASCII C presentation helpers so empty / Unicode-padded / control-bearing
`entry.email` values soft-null to needsEmail / `copy.notConfigured` instead of
inventing a clean mailbox via Unicode `.trim()` or counting as Ready through
prior `Boolean` / `??` gates.

## Scout notes

- Preferred alone-OK **#1032** remains alone-OK vs tip aside from soft conflict on
  shared `app/settings/suppliers.tsx` (tip already owns entry.supplierName ASCII
  C). Soft-seq keeps both imports and paths.
- Skipped contested #972/#887, receive #670/#1108–#1109, and leave-alone approval
  pairing #1365/#1366.
- Deferred Autonomy rule supplierName **#1066** (also alone-OK vs tip catalog
  overlap only) for a later hour after this tip advances.

## Tip adaptations

Preserve tip Settings suppliers entry.supplierName ASCII C
(`displaySupplierName` / localized none) for directory chrome and read-only
a11y supplier argument — do not revert to alone-OK draft #1032 raw
`entry.supplierName`. Soft-seq wires read-only a11y as
`readOnlyEmailAccessibility(supplierName, recipientEmail)`.

Soft-contested tip invent leave-alone adaptation: tip Settings suppliers
entry.supplierName invent
(`tests/settingsSuppliersEntrySupplierNameAsciiC.test.ts`) previously left
stored recipient-email as alone-OK draft #1032
(`entry.email ?? copy.notConfigured` / `Boolean(entry.email)`). Adapted to
preserve the new recipient-email ASCII-C path while still leaving draft-email
save/equality (#690) on raw `entry.email`.

Also preserves tip Daily Report supplier / sales top / signal.line, Inventory
detail / hub, Orders review / hub notice, RecommendationDecisionRow,
SupplierDraftCard, Create Task body, Daily Brief missingData, and Home ASCII-C
pins already on tip. Leaves Autonomy #1066 and contested #972/#887 alone.

## Paths

- `services/domain/presentationSuppliersSettingsRecipientEmailIdentity.ts`
- `app/settings/suppliers.tsx`
- `tests/suppliersSettingsRecipientEmailAsciiC.test.ts`
- `tests/settingsSuppliersEntrySupplierNameAsciiC.test.ts` (tip invent soft adaptation)
- this report

## Inventing / bypass proof

- `Boolean("\u2003") === true` marked Ready incorrectly
- `("\u2003" ?? FALLBACK) === "\u2003"` bypassed `copy.notConfigured`
- `("" ?? FALLBACK) === ""` same bypass
- `"\u2003orders@farm.co\u2003".trim() === "orders@farm.co"` inventing equality
- ASCII C soft-null restores needsEmail / notConfigured presentation

## Verification

- Focused invent: **5/5** (`tests/suppliersSettingsRecipientEmailAsciiC.test.ts`)
- Invent pins **77** assert call sites from source
- Tip invent adaptation: Settings suppliers entry.supplierName pins **102** (was
  **98** on tip #1993; +4)
- Tip invent unchanged: Daily Report supplier **90** / sales top **92** /
  signal.line **95** / Orders review **119** / notice **122** /
  RecommendationDecisionRow **126** / Create Task body **68** / Inventory hub
  **95** / Inventory detail item_name **89** / Inventory detail supplier_name
  **85** / greeting **92** / lowStock **67** / topRisk **67** / summary **64** /
  whyItMatters **63** / Approvals whyItMatters **63** / recommendedAction **61** /
  card.title **63** / approval-title **58** / approve-button **70** /
  missingData item **105** / SupplierDraftCard supplier_name **77**
- Tip invent regression bundle **121/121** (tip #1993 recorded 116; +5)
- `npm run typecheck` — passed
- `npm test` — **2128/2128** (tip #1993 recorded 2123; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1032**. Suggested merge: … → **#1993** → this PR (close draft
**#1032** when it merges; do not also merge #1032).
