# Soft-seq: Autonomy rule supplierName ASCII C

Date: 2027-01-02 03:00Z

## Scope

Soft-seq ready cut of alone-OK draft **#1066** (MISE-005XF) onto tip **#1994**
`@ fa2493db` (`cursor/mise-suppliers-settings-readonly-email-ascii-c-soft-seq-ready`).

Pins Autonomy Settings Supplier scope presentation through ASCII C helpers so
empty / Unicode-padded / control-bearing `rule.supplierName` values soft-null to
localized `autonomy.field.supplier.none` instead of inventing a clean supplier
label via Unicode `.trim()` or bypassing the intentional none marker through
prior `?? "—"`.

## Scout notes

- Preferred alone-OK **#1066** remains alone-OK vs tip aside from soft catalog
  overlap on `i18n/catalog.ts` (additive `autonomy.field.supplier.none` keys)
  and shared tip invent leave-alone comments. Soft-seq applies cleanly onto tip
  Autonomy screen (`rule.supplierName ?? "—"` still present on tip).
- Skipped contested #972/#887, receive #670/#1108–#1109, and leave-alone approval
  pairing #1365/#1366.
- Tip already owns Settings suppliers entry.supplierName / recipient-email,
  Daily Report supplier / sales top / signal.line, and Home ASCII-C pins —
  preserved.

## Tip adaptations

Soft-contested tip invent leave-alone adaptation:

- Tip Settings suppliers recipient-email invent
  (`tests/suppliersSettingsRecipientEmailAsciiC.test.ts`) previously left
  Autonomy rule supplierName (#1066) alone. Adapted to preserve the new Autonomy
  ASCII-C path (`normalizeAutonomyRuleSupplierName` / localized none) and refuse
  the older alone-OK raw `rule.supplierName ?? "—"`.
- Tip Settings suppliers entry.supplierName invent
  (`tests/settingsSuppliersEntrySupplierNameAsciiC.test.ts`) adapted the same
  way and still leaves Settings suppliers screen free of Autonomy helpers.

Focused invent expanded with tip soft-seq leave-alones for tip-owned Settings
suppliers / Daily Report / Home ASCII-C pins and contested line-label paths.

## Paths

- `services/domain/presentationAutonomyRuleSupplierNameIdentity.ts`
- `app/settings/autonomy.tsx`
- `i18n/catalog.ts` (`autonomy.field.supplier.none` EN/ES/zh-Hans)
- `tests/autonomyRuleSupplierNameAsciiC.test.ts`
- `tests/suppliersSettingsRecipientEmailAsciiC.test.ts` (tip invent soft adaptation)
- `tests/settingsSuppliersEntrySupplierNameAsciiC.test.ts` (tip invent soft adaptation)
- this report

## Inventing / bypass proof

- `("\u2003" ?? "—") === "\u2003"` bypassed intentional none marker
- `("" ?? "—") === ""` same bypass
- `"\u2003Sysco\u2003".trim() === "Sysco"` inventing equality
- ASCII C soft-null restores localized `autonomy.field.supplier.none`

## Verification

- Focused invent: **5/5** (`tests/autonomyRuleSupplierNameAsciiC.test.ts`)
- Invent pins **74** assert call sites from source
- Tip invent adaptation: Settings suppliers recipient-email pins **80** (was
  **77** on tip #1994; +3); Settings suppliers entry.supplierName pins **106**
  (was **102** on tip #1994; +4)
- Tip invent unchanged: Daily Report supplier **90** / sales top **92** /
  signal.line **95** / Orders review **119** / notice **122** /
  RecommendationDecisionRow **126** / Create Task body **68** / Inventory hub
  **95** / Inventory detail item_name **89** / Inventory detail supplier_name
  **85** / greeting **92** / lowStock **67** / topRisk **67** / summary **64** /
  whyItMatters **63** / Approvals whyItMatters **63** / recommendedAction **61** /
  card.title **63** / approval-title **58** / approve-button **70** /
  missingData item **105** / SupplierDraftCard supplier_name **77**
- Tip invent regression bundle **126/126** (tip #1994: 121; +5)
- `npm run typecheck` — passed
- `npm test` — **2133/2133** (tip #1994: 2128; +5)
- `npm run security:static` + `security:backend` — passed
- `npm run design:static` — passed

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.

Supersedes draft **#1066**. Suggested merge: … → **#1994** → this PR (close draft
**#1066** when it merges; do not also merge #1066).
