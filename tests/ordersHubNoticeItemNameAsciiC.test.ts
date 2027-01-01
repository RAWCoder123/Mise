import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiTrimOrdersHubNoticeItemName,
  canonicalizeOrdersHubNoticeItemName,
  normalizeOrdersHubNoticeItemName
} from "../services/domain/presentationOrdersHubNoticeItemNameIdentity";

const identitySource = readFileSync(
  new URL(
    "../services/domain/presentationOrdersHubNoticeItemNameIdentity.ts",
    import.meta.url
  ),
  "utf8"
);
const ordersSource = readFileSync(
  new URL("../app/(tabs)/orders.tsx", import.meta.url),
  "utf8"
);
const catalogSource = readFileSync(new URL("../i18n/catalog.ts", import.meta.url), "utf8");
const homeSource = readFileSync(new URL("../app/(tabs)/home.tsx", import.meta.url), "utf8");
const inventoryHubSource = readFileSync(
  new URL("../app/(tabs)/inventory.tsx", import.meta.url),
  "utf8"
);
const dailyReportSource = readFileSync(
  new URL("../app/more/daily-report.tsx", import.meta.url),
  "utf8"
);
const dailyBriefBoardSource = readFileSync(
  new URL("../components/dailyBrief/DailyBriefBoard.tsx", import.meta.url),
  "utf8"
);
const createTaskSource = readFileSync(
  new URL("../app/more/create-task.tsx", import.meta.url),
  "utf8"
);
const recommendationRowSource = readFileSync(
  new URL("../components/RecommendationDecisionRow.tsx", import.meta.url),
  "utf8"
);

const itemName = "Roma Tomatoes";
const em = "\u2003";
const nbsp = "\u00a0";

test("MISE-005WW pins Orders hub notice item_name to ASCII C", () => {
  assert.match(identitySource, /MISE-005WW/);
  assert.match(ordersSource, /MISE-005WW/);

  assert.match(
    identitySource,
    /export function asciiTrimOrdersHubNoticeItemName\(value: string\) \{\s*return value\.replace\(\/\^\[ \\t\\n\\r\\f\\v\]\+/
  );

  assert.match(
    ordersSource,
    /from "\.\.\/\.\.\/services\/domain\/presentationOrdersHubNoticeItemNameIdentity"/
  );
  assert.match(ordersSource, /normalizeOrdersHubNoticeItemName\(/);
  assert.match(
    ordersSource,
    /normalizeOrdersHubNoticeItemName\(approved\.item_name\)\s*\|\|\s*t\("orders\.notice\.itemName\.none"\)/
  );
  assert.match(
    ordersSource,
    /normalizeOrdersHubNoticeItemName\(dismissed\.item_name\)\s*\|\|\s*t\("orders\.notice\.itemName\.none"\)/
  );
  assert.match(
    ordersSource,
    /normalizeOrdersHubNoticeItemName\(restored\.item_name\)\s*\|\|\s*t\("orders\.notice\.itemName\.none"\)/
  );
  assert.match(
    ordersSource,
    /normalizeOrdersHubNoticeItemName\(\s*visibleUndoAction\.recommendation\.item_name\s*\)\s*\|\|\s*t\("orders\.notice\.itemName\.none"\)/
  );
  assert.doesNotMatch(
    ordersSource,
    /t\("orders\.notice\.approved", \{\s*item:\s*approved\.item_name\s*\}\)/
  );
  assert.doesNotMatch(
    ordersSource,
    /t\("orders\.notice\.dismissed", \{\s*item:\s*dismissed\.item_name\s*\}\)/
  );
  assert.doesNotMatch(
    ordersSource,
    /t\("orders\.notice\.undoRestored", \{\s*item:\s*restored\.item_name\s*\}\)/
  );
  assert.doesNotMatch(
    ordersSource,
    /\{\s*item:\s*visibleUndoAction\.recommendation\.item_name\s*\}/
  );

  assert.match(catalogSource, /"orders\.notice\.itemName\.none": "Item"/);
  assert.match(catalogSource, /"orders\.notice\.itemName\.none": "Artículo"/);
  assert.match(catalogSource, /"orders\.notice\.itemName\.none": "商品"/);

  // Leave sibling item_name / supplier_name tips alone.
  assert.doesNotMatch(ordersSource, /normalizeRecommendationDecisionRowItemName/);
  assert.doesNotMatch(ordersSource, /normalizeInventoryHubItemName/);
  assert.doesNotMatch(ordersSource, /normalizeInventoryDetailItemName/);
  // Soft-seq tip adaptation: later tip soft-seq of #1051 / MISE-005WQ owns
  // Orders review supplier_name ASCII C. Preserve that tip path rather than
  // requiring the older alone-OK absence from draft #1057.
  assert.match(ordersSource, /normalizeOrdersReviewSupplierName\(/);
  assert.doesNotMatch(ordersSource, /normalizeSupplierDraftCardSupplierName/);
  assert.doesNotMatch(ordersSource, /normalizeSupplierDraftLine/);
  assert.doesNotMatch(ordersSource, /normalizeInventoryCountLineItemName/);
  assert.doesNotMatch(identitySource, /presentationRecommendationDecisionRowItemNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationInventoryHubItemNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationInventoryDetailItemNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationOrdersReviewSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationSupplierDraftCardSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationInventoryCountLineItemNameIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);

  // Soft-seq tip adaptation: later tip soft-seq of #1055 / MISE-005WU owns
  // RecommendationDecisionRow item_name ASCII C. Preserve that tip path rather
  // than requiring the older alone-OK raw pass-through from draft #1057.
  assert.match(
    recommendationRowSource,
    /normalizeRecommendationDecisionRowItemName\(recommendation\.item_name\)\s*\|\|\s*t\("orders\.recommendation\.itemName\.none"\)/
  );
  assert.doesNotMatch(recommendationRowSource, /normalizeOrdersHubNoticeItemName/);
  assert.doesNotMatch(recommendationRowSource, /presentationOrdersHubNoticeItemNameIdentity/);

  // Leave copied-supplier notice and telemetry supplier_name on raw fields.
  assert.match(
    ordersSource,
    /t\("orders\.notice\.copied", \{\s*supplier:\s*order\.supplier_name\s*\}\)/
  );

  // Soft-seq tip adaptation: tip #1985 already owns Create Task list display
  // body ASCII C, Daily Brief missingData item ASCII C, Daily Report
  // signal.line / sales top itemName ASCII C, Inventory hub item.item_name
  // ASCII C, Home greeting / StatusNotice / ApprovalsSection ASCII-C pins,
  // POS/Gmail connection-failure StatusNotice titles, pilot-readiness one-tap
  // gate, and purchase-authority recovery chrome. Preserve those tip paths
  // rather than requiring older alone-OK raw pass-throughs from draft #1057.
  assert.match(createTaskSource, /normalizeCreateTaskListDisplayBody\(/);
  assert.match(
    createTaskSource,
    /listBody \|\| t\("operatorTasks\.list\.body\.none"\)/
  );
  assert.doesNotMatch(createTaskSource, /normalizeOrdersHubNoticeItemName/);
  assert.doesNotMatch(createTaskSource, /presentationOrdersHubNoticeItemNameIdentity/);
  assert.match(dailyBriefBoardSource, /normalizeDailyBriefMissingDataItem\(/);
  assert.match(
    dailyBriefBoardSource,
    /normalizeDailyBriefMissingDataItem\(item\)\s*\|\|\s*\n?\s*t\("dailyBrief\.missingData\.item\.none"\)/
  );
  assert.doesNotMatch(dailyBriefBoardSource, /normalizeOrdersHubNoticeItemName/);
  assert.doesNotMatch(dailyBriefBoardSource, /presentationOrdersHubNoticeItemNameIdentity/);
  assert.match(dailyReportSource, /normalizeDailyReportSignalLine\(/);
  assert.match(
    dailyReportSource,
    /normalizeDailyReportSignalLine\(signal\.line\)\s*\|\|\s*\n?\s*t\("dailyReport\.signal\.line\.none"\)/
  );
  assert.match(dailyReportSource, /normalizeDailyReportSalesTopItemName\(/);
  assert.match(
    dailyReportSource,
    /normalizeDailyReportSalesTopItemName\(item\.itemName\)\s*\|\|\s*\n?\s*t\("dailyReport\.sales\.topItem\.itemName\.none"\)/
  );
  assert.doesNotMatch(dailyReportSource, /normalizeOrdersHubNoticeItemName/);
  assert.doesNotMatch(dailyReportSource, /presentationOrdersHubNoticeItemNameIdentity/);
  assert.match(inventoryHubSource, /normalizeInventoryHubItemName\(/);
  assert.match(
    inventoryHubSource,
    /normalizeInventoryHubItemName\(item\.item_name\)\s*\|\|\s*t\("inventory\.row\.itemName\.none"\)/
  );
  assert.doesNotMatch(inventoryHubSource, /normalizeOrdersHubNoticeItemName/);
  assert.doesNotMatch(inventoryHubSource, /presentationOrdersHubNoticeItemNameIdentity/);
  assert.match(homeSource, /normalizeHomeGreetingRestaurantName\(/);
  assert.match(homeSource, /normalizeHomeStatusTopRisk\(/);
  assert.doesNotMatch(homeSource, /brief\.restaurantStatus\.topRisk\?\.trim\(\)/);
  assert.match(homeSource, /normalizeHomeStatusRestaurantSummary\(/);
  assert.match(homeSource, /normalizeHomeStatusWhyItMatters\(/);
  assert.match(homeSource, /normalizeHomeStatusApprovalTitle\(/);
  assert.match(homeSource, /normalizeHomeApprovalsWhyItMatters\(/);
  assert.match(homeSource, /normalizeHomeApprovalsRecommendedAction\(/);
  assert.match(homeSource, /normalizeHomeApprovalsCardTitle\(/);
  assert.match(homeSource, /normalizeHomeApprovalsApproveButtonTitle\(/);
  assert.match(homeSource, /normalizeHomeStatusLowStockItemName\(/);
  assert.match(homeSource, /home\.alert\.posSync\.title/);
  assert.match(homeSource, /home\.alert\.gmailSync\.title/);
  assert.match(
    homeSource,
    /const canOneTap = Boolean\(card\.recommendationId\) && canOneTapRecommend;/
  );
  assert.match(homeSource, /resolvePurchaseAuthorityBlockerRecovery\(/);
  assert.doesNotMatch(homeSource, /normalizeOrdersHubNoticeItemName/);
  assert.doesNotMatch(homeSource, /presentationOrdersHubNoticeItemNameIdentity/);

  // Preserve tip Orders pilot-readiness and purchase-authority recovery chrome.
  assert.match(ordersSource, /OrdersPilotReadinessNotice/);
  assert.match(ordersSource, /pilotRecommendUiGate\(/);
  assert.match(ordersSource, /isPurchaseAuthorityBlockedError\(/);
  assert.match(ordersSource, /purchaseAuthorityBlockerMessageKey\(/);
  assert.match(ordersSource, /authority=\{recommendationAuthorities\[recommendation\.id\]\}/);
  assert.match(ordersSource, /setupBlocked=\{!readinessGate\.canOneTapRecommend\}/);

  const identityCode = identitySource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(identityCode, /presentationCreateTaskListDisplayBodyIdentity/);
  assert.doesNotMatch(identityCode, /presentationDailyBriefMissingDataItemIdentity/);
  assert.doesNotMatch(identityCode, /presentationDailyReportSignalLineIdentity/);
  assert.doesNotMatch(identityCode, /presentationDailyReportSalesTopItemNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationInventoryHubItemNameIdentity/);
  assert.doesNotMatch(identityCode, /homeGreetingRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /homeStatusTopRiskIdentity/);
  assert.doesNotMatch(identityCode, /homeStatusRestaurantSummaryIdentity/);
  assert.doesNotMatch(identityCode, /homeStatusWhyItMattersIdentity/);
  assert.doesNotMatch(identityCode, /homeStatusApprovalTitleIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsWhyItMattersIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsRecommendedActionIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsCardTitleIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsApproveButtonTitleIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeStatusLowStockItemNameIdentity/);

  assert.equal(normalizeOrdersHubNoticeItemName(itemName), itemName);
  assert.equal(normalizeOrdersHubNoticeItemName(` ${itemName} `), itemName);
  assert.equal(
    normalizeOrdersHubNoticeItemName(`Artículo ${itemName}`),
    `Artículo ${itemName}`
  );
});

test("Unicode padding invents via trim and is soft-nulled for Orders hub notice item names", () => {
  const padded = `${em}${itemName}${em}`;
  const nbspName = `${nbsp}${itemName}${nbsp}`;
  const internalEm = `Roma${em}Tomatoes`;
  const internalNbsp = `Roma${nbsp}Tomatoes`;

  // Inventing proof: Unicode trim would invent the clean item name.
  assert.equal(padded.trim(), itemName);
  assert.equal(nbspName.trim(), itemName);
  assert.equal(Boolean(padded), true);
  assert.equal(Boolean(nbspName), true);

  // ASCII C prep refuses that inventing equality.
  assert.equal(asciiTrimOrdersHubNoticeItemName(padded), padded);
  assert.equal(canonicalizeOrdersHubNoticeItemName(padded), null);
  assert.equal(canonicalizeOrdersHubNoticeItemName(nbspName), null);
  assert.equal(normalizeOrdersHubNoticeItemName(padded), null);
  assert.equal(normalizeOrdersHubNoticeItemName(nbspName), null);
  assert.equal(normalizeOrdersHubNoticeItemName(padded) || "FALLBACK", "FALLBACK");

  // Internal Unicode spaces are not stripped; they remain durable content.
  assert.equal(canonicalizeOrdersHubNoticeItemName(internalEm), internalEm);
  assert.equal(normalizeOrdersHubNoticeItemName(internalNbsp), internalNbsp);
  assert.equal(normalizeOrdersHubNoticeItemName(internalEm), internalEm);
});

test("soft empty, controls, and non-strings fail closed for Orders hub notice item names", () => {
  assert.equal(normalizeOrdersHubNoticeItemName(undefined), null);
  assert.equal(normalizeOrdersHubNoticeItemName(null), null);
  assert.equal(normalizeOrdersHubNoticeItemName(""), null);
  assert.equal(normalizeOrdersHubNoticeItemName("   "), null);
  assert.equal(normalizeOrdersHubNoticeItemName(123 as unknown as string), null);
  assert.equal(normalizeOrdersHubNoticeItemName(`\u0001${itemName}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizeOrdersHubNoticeItemName(`${itemName}\t`), itemName);
  assert.equal(normalizeOrdersHubNoticeItemName(`${itemName}\u0007`), null);
  assert.equal(normalizeOrdersHubNoticeItemName(em), null);
});

test("Orders hub notice bypass proof: empty and Unicode-only-space names soft-null to localized none", () => {
  // Prior always-pass-name path still interpolated blank-looking item identity
  // into StatusNotice and undo-toast copy.
  assert.equal(normalizeOrdersHubNoticeItemName(""), null);
  assert.equal(normalizeOrdersHubNoticeItemName(em), null);
  assert.equal(normalizeOrdersHubNoticeItemName(nbsp), null);
  assert.match(
    ordersSource,
    /normalizeOrdersHubNoticeItemName\(approved\.item_name\)\s*\|\|\s*t\("orders\.notice\.itemName\.none"\)/
  );
});

test("Orders hub notice item-name identity refuses Unicode inventing equality", () => {
  const padded = `${em}${itemName}${em}`;
  assert.notEqual(asciiTrimOrdersHubNoticeItemName(padded), padded.trim());
  assert.equal(normalizeOrdersHubNoticeItemName(padded), null);
  assert.equal(normalizeOrdersHubNoticeItemName(`\t${itemName}\n`), itemName);
});
