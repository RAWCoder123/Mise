import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiTrimSettingsSuppliersEntrySupplierName,
  canonicalizeSettingsSuppliersEntrySupplierName,
  normalizeSettingsSuppliersEntrySupplierName
} from "../services/domain/presentationSettingsSuppliersEntrySupplierNameIdentity";

const identitySource = readFileSync(
  new URL(
    "../services/domain/presentationSettingsSuppliersEntrySupplierNameIdentity.ts",
    import.meta.url
  ),
  "utf8"
);
const screenSource = readFileSync(
  new URL("../app/settings/suppliers.tsx", import.meta.url),
  "utf8"
);
const catalogSource = readFileSync(new URL("../i18n/catalog.ts", import.meta.url), "utf8");
const inventoryDetailSource = readFileSync(new URL("../app/inventory/[id].tsx", import.meta.url), "utf8");
const inventoryHubSource = readFileSync(
  new URL("../app/(tabs)/inventory.tsx", import.meta.url),
  "utf8"
);
const ordersSource = readFileSync(new URL("../app/(tabs)/orders.tsx", import.meta.url), "utf8");
const homeSource = readFileSync(new URL("../app/(tabs)/home.tsx", import.meta.url), "utf8");
const recommendationRowSource = readFileSync(
  new URL("../components/RecommendationDecisionRow.tsx", import.meta.url),
  "utf8"
);
const supplierDraftCardSource = readFileSync(
  new URL("../components/SupplierDraftCard.tsx", import.meta.url),
  "utf8"
);
const dailyReportSource = readFileSync(new URL("../app/more/daily-report.tsx", import.meta.url), "utf8");
const autonomySource = readFileSync(new URL("../app/settings/autonomy.tsx", import.meta.url), "utf8");

const supplierName = "Sysco";
const em = "\u2003";
const nbsp = "\u00a0";

test("MISE-005WT pins Settings suppliers entry.supplierName to ASCII C", () => {
  assert.match(identitySource, /MISE-005WT/);
  assert.match(screenSource, /MISE-005WT/);

  assert.match(
    identitySource,
    /export function asciiTrimSettingsSuppliersEntrySupplierName\(value: string\) \{\s*return value\.replace\(\/\^\[ \\t\\n\\r\\f\\v\]\+/
  );
  assert.ok(identitySource.includes("/[\\u0000-\\u001f\\u007f]/"));
  // Single-line name tips preserve NBSP — do not fold into plain space.
  assert.ok(!identitySource.includes('.replace(/\\u00a0/g, " ")'));
  const trimFn = identitySource.slice(
    identitySource.indexOf("export function asciiTrimSettingsSuppliersEntrySupplierName("),
    identitySource.indexOf("function hasControlCharacters(")
  );
  assert.doesNotMatch(trimFn, /\.trim\(\)/);
  assert.doesNotMatch(trimFn, /\\s/);
  assert.doesNotMatch(trimFn, /\.toLowerCase\(\)/);

  assert.match(
    screenSource,
    /from "\.\.\/\.\.\/services\/domain\/presentationSettingsSuppliersEntrySupplierNameIdentity"/
  );
  assert.match(screenSource, /normalizeSettingsSuppliersEntrySupplierName\(/);
  assert.match(
    screenSource,
    /normalizeSettingsSuppliersEntrySupplierName\(entry\.supplierName\)\s*\|\|\s*t\("settings\.suppliers\.supplierName\.none"\)/
  );
  assert.doesNotMatch(
    screenSource,
    /<Text style=\{styles\.supplierName\} numberOfLines=\{2\}>\{entry\.supplierName\}<\/Text>/
  );

  // Tip soft-seq covers schedule notice / day / cutoff a11y interpolations that
  // landed after draft #1054, in addition to directory chrome + email notices.
  assert.match(screenSource, /copy\.scheduleSavedBody\(displaySupplierName\(entry\)\)/);
  assert.match(screenSource, /copy\.scheduleErrorBody\(displaySupplierName\(entry\)\)/);
  assert.match(screenSource, /copy\.dayAccessibility\(\s*supplierName,/);
  assert.match(screenSource, /copy\.cutoffAccessibility\(supplierName\)/);
  assert.match(screenSource, /copy\.saveScheduleAccessibility\(supplierName\)/);

  assert.match(catalogSource, /"settings\.suppliers\.supplierName\.none": "Supplier"/);
  assert.match(catalogSource, /"settings\.suppliers\.supplierName\.none": "Proveedor"/);
  assert.match(catalogSource, /"settings\.suppliers\.supplierName\.none": "供应商"/);

  // Leave sibling supplier_name / rename-prep / email tips alone on this tip.
  assert.doesNotMatch(screenSource, /normalizeInventoryDetailSupplierName/);
  assert.doesNotMatch(screenSource, /normalizeOrdersReviewSupplierName/);
  assert.doesNotMatch(screenSource, /normalizeSupplierDraftCardSupplierName/);
  assert.doesNotMatch(screenSource, /normalizeDailyReportSupplierName/);
  assert.doesNotMatch(screenSource, /canonicalSupplierSettingsDisplayName/);
  assert.doesNotMatch(screenSource, /canonicalSupplierDisplayName/);
  assert.doesNotMatch(identitySource, /presentationInventoryDetailSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationOrdersReviewSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationSupplierDraftCardSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationDailyReportSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /supplierSettingsNameIdentity/);
  assert.doesNotMatch(identitySource, /supplierDisplayNameIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);

  // Leave rename prep and draft seeding on raw entry fields. Soft-seq tip invent
  // leave-alone adaptation: tip now also owns Settings suppliers stored
  // recipient-email ASCII C (MISE-005VX / soft-seq of #1032). Preserve that tip
  // path rather than requiring the older alone-OK raw
  // `entry.email ?? copy.notConfigured` / Boolean(entry.email) gates.
  assert.match(screenSource, /function canonicalSupplierName\(/);
  assert.match(
    screenSource,
    /const draftName = draftNames\[key\] \?\? entry\.supplierName;/
  );
  assert.match(
    screenSource,
    /const nameUnchanged = canonicalSupplierName\(draftName\) === entry\.supplierName;/
  );
  assert.match(screenSource, /normalizeSuppliersSettingsRecipientEmail\(entry\.email\)/);
  assert.match(screenSource, /recipientEmail \|\| copy\.notConfigured/);
  assert.doesNotMatch(screenSource, /\{entry\.email \?\? copy\.notConfigured\}/);
  assert.doesNotMatch(screenSource, /Boolean\(entry\.email\)/);
  // Draft equality / save path still uses raw entry.email (owned by #690).
  assert.match(
    screenSource,
    /draftEmail\.trim\(\)\.toLowerCase\(\) === \(entry\.email \?\? ""\)\.toLowerCase\(\)/
  );

  // Soft-seq tip adaptation: tip already owns Daily Report supplier.supplierName /
  // sales top / signal.line, Inventory detail supplier_name / item_name, Orders
  // review / hub notice, RecommendationDecisionRow, SupplierDraftCard
  // supplier_name, Inventory hub, and Home ASCII-C pins. Preserve those tip
  // paths rather than requiring older alone-OK raw pass-throughs from draft
  // #1054.
  assert.match(dailyReportSource, /normalizeDailyReportSupplierName\(/);
  assert.match(
    dailyReportSource,
    /normalizeDailyReportSupplierName\(\s*supplier\.supplierName\s*\)\s*\|\|\s*t\("dailyReport\.supplierReliability\.supplierName\.none"\)/
  );
  assert.match(dailyReportSource, /normalizeDailyReportSalesTopItemName\(/);
  assert.match(dailyReportSource, /normalizeDailyReportSignalLine\(/);
  assert.doesNotMatch(dailyReportSource, /normalizeSettingsSuppliersEntrySupplierName/);
  assert.match(
    inventoryDetailSource,
    /normalizeInventoryDetailSupplierName\(\s*item\.supplier_name\s*\)\s*\|\|\s*t\("inventory\.detail\.supplierName\.none"\)/
  );
  assert.match(
    inventoryDetailSource,
    /normalizeInventoryDetailItemName\(item\?\.item_name\)\s*\|\|\s*t\("inventory\.detail\.title"\)/
  );
  assert.doesNotMatch(inventoryDetailSource, /normalizeSettingsSuppliersEntrySupplierName/);
  assert.match(inventoryHubSource, /normalizeInventoryHubItemName\(/);
  assert.doesNotMatch(inventoryHubSource, /normalizeSettingsSuppliersEntrySupplierName/);
  assert.match(ordersSource, /normalizeOrdersReviewSupplierName\(/);
  assert.match(ordersSource, /normalizeOrdersHubNoticeItemName\(/);
  assert.doesNotMatch(ordersSource, /normalizeSettingsSuppliersEntrySupplierName/);
  assert.match(
    recommendationRowSource,
    /normalizeRecommendationDecisionRowItemName\(recommendation\.item_name\)\s*\|\|\s*t\("orders\.recommendation\.itemName\.none"\)/
  );
  assert.doesNotMatch(recommendationRowSource, /normalizeSettingsSuppliersEntrySupplierName/);
  assert.match(supplierDraftCardSource, /normalizeSupplierDraftCardSupplierName\(/);
  assert.match(
    supplierDraftCardSource,
    /normalizeSupplierDraftCardSupplierName\(order\.supplier_name\)\s*\|\|\s*t\("orders\.card\.supplier\.none"\)/
  );
  assert.doesNotMatch(supplierDraftCardSource, /normalizeSettingsSuppliersEntrySupplierName/);
  assert.match(homeSource, /normalizeHomeGreetingRestaurantName\(/);
  assert.match(homeSource, /normalizeHomeStatusLowStockItemName\(/);
  assert.match(homeSource, /normalizeHomeStatusApprovalTitle\(/);
  assert.match(homeSource, /home\.alert\.posSync\.title/);
  assert.match(homeSource, /home\.alert\.gmailSync\.title/);
  assert.match(homeSource, /resolvePurchaseAuthorityBlockerRecovery\(/);
  assert.doesNotMatch(homeSource, /normalizeSettingsSuppliersEntrySupplierName/);
  assert.doesNotMatch(homeSource, /presentationSettingsSuppliersEntrySupplierNameIdentity/);

  // Leave contested supplier draft line labels (#972 / #887), Orders detail
  // title (#1016), and miseDomain draft-order (#1034) alone.
  assert.doesNotMatch(screenSource, /normalizeOrdersDetailTitleSupplierName/);
  assert.doesNotMatch(screenSource, /presentationSupplierDraftLineIdentity/);
  assert.doesNotMatch(screenSource, /orderPresentationLineIdentity/);

  // Soft-seq tip invent leave-alone adaptation: tip now owns Autonomy rule
  // supplierName ASCII C (MISE-005XF / soft-seq of #1066). Preserve that tip
  // path; do not require the older alone-OK raw `rule.supplierName ?? "—"` gate.
  assert.match(
    autonomySource,
    /normalizeAutonomyRuleSupplierName\(rule\.supplierName\)\s*\|\|\s*\n?\s*t\("autonomy\.field\.supplier\.none"\)/
  );
  assert.doesNotMatch(autonomySource, /rule\.supplierName\s*\?\?\s*"—"/);
  assert.doesNotMatch(screenSource, /normalizeAutonomyRuleSupplierName/);
  assert.doesNotMatch(identitySource, /presentationAutonomyRuleSupplierNameIdentity/);

  assert.equal(normalizeSettingsSuppliersEntrySupplierName(supplierName), supplierName);
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(` ${supplierName} `), supplierName);
  assert.equal(
    normalizeSettingsSuppliersEntrySupplierName(`Proveedor ${supplierName}`),
    `Proveedor ${supplierName}`
  );
});

test("Unicode padding invents via trim and is soft-nulled for Settings suppliers entry names", () => {
  const padded = `${em}${supplierName}${em}`;
  const nbspName = `${nbsp}${supplierName}${nbsp}`;
  const internalEm = `Sys${em}co`;
  const internalNbsp = `Sys${nbsp}co`;

  // Inventing proof: Unicode trim would invent the clean supplier name.
  assert.equal(padded.trim(), supplierName);
  assert.equal(nbspName.trim(), supplierName);
  assert.equal(Boolean(padded), true);
  assert.equal(Boolean(nbspName), true);

  // ASCII C prep refuses that inventing equality.
  assert.equal(asciiTrimSettingsSuppliersEntrySupplierName(padded), padded);
  assert.equal(canonicalizeSettingsSuppliersEntrySupplierName(padded), null);
  assert.equal(canonicalizeSettingsSuppliersEntrySupplierName(nbspName), null);
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(padded), null);
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(nbspName), null);
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(padded) || "FALLBACK", "FALLBACK");

  // Internal Unicode spaces are not stripped; they remain durable content.
  assert.equal(canonicalizeSettingsSuppliersEntrySupplierName(internalEm), internalEm);
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(internalNbsp), internalNbsp);
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(internalEm), internalEm);
});

test("soft empty, controls, and non-strings fail closed for Settings suppliers entry names", () => {
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(undefined), null);
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(null), null);
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(""), null);
  assert.equal(normalizeSettingsSuppliersEntrySupplierName("   "), null);
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(123 as unknown as string), null);
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(`\u0001${supplierName}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(`${supplierName}\t`), supplierName);
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(`${supplierName}\u0007`), null);
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(em), null);
});

test("Settings suppliers bypass proof: empty and Unicode-only-space names soft-null to localized none", () => {
  // Prior always-pass-name path still rendered blank-looking supplier identity
  // on the directory supplierName Text and a11y / notice interpolations.
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(""), null);
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(em), null);
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(nbsp), null);
  assert.match(
    screenSource,
    /normalizeSettingsSuppliersEntrySupplierName\(entry\.supplierName\)\s*\|\|\s*t\("settings\.suppliers\.supplierName\.none"\)/
  );
});

test("Settings suppliers entry supplier-name identity refuses Unicode inventing equality", () => {
  const padded = `${em}${supplierName}${em}`;
  assert.notEqual(asciiTrimSettingsSuppliersEntrySupplierName(padded), padded.trim());
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(padded), null);
  assert.equal(normalizeSettingsSuppliersEntrySupplierName(`\t${supplierName}\n`), supplierName);
});
