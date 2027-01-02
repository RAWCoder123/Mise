import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiTrimOrdersReviewSupplierName,
  canonicalizeOrdersReviewSupplierName,
  normalizeOrdersReviewSupplierName
} from "../services/domain/presentationOrdersReviewSupplierNameIdentity";

const identitySource = readFileSync(
  new URL("../services/domain/presentationOrdersReviewSupplierNameIdentity.ts", import.meta.url),
  "utf8"
);
const ordersSource = readFileSync(new URL("../app/(tabs)/orders.tsx", import.meta.url), "utf8");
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
const supplierDraftCardSource = readFileSync(
  new URL("../components/SupplierDraftCard.tsx", import.meta.url),
  "utf8"
);

const supplierName = "Sysco";
const em = "\u2003";
const nbsp = "\u00a0";

test("MISE-005WQ pins Orders review recommendation supplier_name to ASCII C", () => {
  assert.match(identitySource, /MISE-005WQ/);
  assert.match(ordersSource, /MISE-005WQ/);

  assert.match(
    identitySource,
    /export function asciiTrimOrdersReviewSupplierName\(value: string\) \{\s*return value\.replace\(\/\^\[ \\t\\n\\r\\f\\v\]\+/
  );

  assert.match(
    ordersSource,
    /from "\.\.\/\.\.\/services\/domain\/presentationOrdersReviewSupplierNameIdentity"/
  );
  assert.match(ordersSource, /normalizeOrdersReviewSupplierName\(/);
  assert.match(
    ordersSource,
    /normalizeOrdersReviewSupplierName\(\s*groupedRecommendations\[0\]\?\.supplierName\s*\)\s*\|\|\s*t\("orders\.review\.supplierName\.none"\)/
  );
  assert.match(
    ordersSource,
    /normalizeOrdersReviewSupplierName\(supplierName\)\s*\|\|\s*t\("orders\.review\.supplierName\.none"\)/
  );
  assert.doesNotMatch(
    ordersSource,
    /<Text style=\{styles\.supplierName\}>\{supplierName\}<\/Text>/
  );
  assert.doesNotMatch(
    ordersSource,
    /\? groupedRecommendations\[0\]\?\.supplierName\s*:/
  );

  assert.match(catalogSource, /"orders\.review\.supplierName\.none": "Supplier"/);
  assert.match(catalogSource, /"orders\.review\.supplierName\.none": "Proveedor"/);
  assert.match(catalogSource, /"orders\.review\.supplierName\.none": "供应商"/);

  // Leave SupplierDraftCard and Orders detail title tips alone on this tip.
  assert.doesNotMatch(ordersSource, /normalizeSupplierDraftCardSupplierName/);
  assert.doesNotMatch(ordersSource, /normalizeOrdersDetailTitleSupplierName/);
  assert.doesNotMatch(identitySource, /presentationSupplierDraftCardSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /ordersDetailTitleSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationDraftOrderSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);

  // Leave orders.notice.copied order.supplier_name interpolations alone.
  assert.match(
    ordersSource,
    /t\("orders\.notice\.copied", \{\s*supplier:\s*order\.supplier_name\s*\}\)/
  );

  // Soft-seq tip adaptation: tip #1987 already owns RecommendationDecisionRow
  // item_name ASCII C, Orders hub notice item_name ASCII C, Create Task list
  // display body ASCII C, Daily Brief missingData item ASCII C, Daily Report
  // signal.line / sales top itemName ASCII C, Inventory hub item.item_name
  // ASCII C, Home greeting / StatusNotice / ApprovalsSection ASCII-C pins,
  // POS/Gmail connection-failure StatusNotice titles, pilot-readiness one-tap
  // gate, and purchase-authority recovery chrome. Preserve those tip paths
  // rather than requiring older alone-OK raw pass-throughs from draft #1051.
  assert.match(ordersSource, /normalizeOrdersHubNoticeItemName\(/);
  assert.match(
    ordersSource,
    /normalizeOrdersHubNoticeItemName\(approved\.item_name\)\s*\|\|\s*t\("orders\.notice\.itemName\.none"\)/
  );
  assert.doesNotMatch(ordersSource, /normalizeRecommendationDecisionRowItemName/);
  assert.doesNotMatch(ordersSource, /presentationRecommendationDecisionRowItemNameIdentity/);
  assert.match(ordersSource, /OrdersPilotReadinessNotice/);
  assert.match(ordersSource, /pilotRecommendUiGate\(/);
  assert.match(ordersSource, /isPurchaseAuthorityBlockedError\(/);
  assert.match(ordersSource, /purchaseAuthorityBlockerMessageKey\(/);
  assert.match(ordersSource, /authority=\{recommendationAuthorities\[recommendation\.id\]\}/);
  assert.match(ordersSource, /setupBlocked=\{!readinessGate\.canOneTapRecommend\}/);
  assert.match(
    recommendationRowSource,
    /normalizeRecommendationDecisionRowItemName\(recommendation\.item_name\)\s*\|\|\s*t\("orders\.recommendation\.itemName\.none"\)/
  );
  assert.doesNotMatch(recommendationRowSource, /normalizeOrdersReviewSupplierName/);
  assert.doesNotMatch(recommendationRowSource, /presentationOrdersReviewSupplierNameIdentity/);
  assert.doesNotMatch(supplierDraftCardSource, /normalizeOrdersReviewSupplierName/);
  assert.doesNotMatch(supplierDraftCardSource, /presentationOrdersReviewSupplierNameIdentity/);
  assert.match(createTaskSource, /normalizeCreateTaskListDisplayBody\(/);
  assert.match(
    createTaskSource,
    /listBody \|\| t\("operatorTasks\.list\.body\.none"\)/
  );
  assert.doesNotMatch(createTaskSource, /normalizeOrdersReviewSupplierName/);
  assert.doesNotMatch(createTaskSource, /presentationOrdersReviewSupplierNameIdentity/);
  assert.match(dailyBriefBoardSource, /normalizeDailyBriefMissingDataItem\(/);
  assert.match(
    dailyBriefBoardSource,
    /normalizeDailyBriefMissingDataItem\(item\)\s*\|\|\s*\n?\s*t\("dailyBrief\.missingData\.item\.none"\)/
  );
  assert.doesNotMatch(dailyBriefBoardSource, /normalizeOrdersReviewSupplierName/);
  assert.doesNotMatch(dailyBriefBoardSource, /presentationOrdersReviewSupplierNameIdentity/);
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
  assert.doesNotMatch(dailyReportSource, /normalizeOrdersReviewSupplierName/);
  assert.doesNotMatch(dailyReportSource, /presentationOrdersReviewSupplierNameIdentity/);
  assert.match(inventoryHubSource, /normalizeInventoryHubItemName\(/);
  assert.match(
    inventoryHubSource,
    /normalizeInventoryHubItemName\(item\.item_name\)\s*\|\|\s*t\("inventory\.row\.itemName\.none"\)/
  );
  assert.doesNotMatch(inventoryHubSource, /normalizeOrdersReviewSupplierName/);
  assert.doesNotMatch(inventoryHubSource, /presentationOrdersReviewSupplierNameIdentity/);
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
  assert.doesNotMatch(homeSource, /normalizeOrdersReviewSupplierName/);
  assert.doesNotMatch(homeSource, /presentationOrdersReviewSupplierNameIdentity/);

  const identityCode = identitySource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(identityCode, /presentationOrdersHubNoticeItemNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationRecommendationDecisionRowItemNameIdentity/);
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

  assert.equal(normalizeOrdersReviewSupplierName(supplierName), supplierName);
  assert.equal(normalizeOrdersReviewSupplierName(` ${supplierName} `), supplierName);
  assert.equal(
    normalizeOrdersReviewSupplierName(`Proveedor ${supplierName}`),
    `Proveedor ${supplierName}`
  );
});

test("Unicode padding invents via trim and is soft-nulled for Orders review supplier names", () => {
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
  assert.equal(asciiTrimOrdersReviewSupplierName(padded), padded);
  assert.equal(canonicalizeOrdersReviewSupplierName(padded), null);
  assert.equal(canonicalizeOrdersReviewSupplierName(nbspName), null);
  assert.equal(normalizeOrdersReviewSupplierName(padded), null);
  assert.equal(normalizeOrdersReviewSupplierName(nbspName), null);
  assert.equal(normalizeOrdersReviewSupplierName(padded) || "FALLBACK", "FALLBACK");

  // Internal Unicode spaces are not stripped; they remain durable content.
  assert.equal(canonicalizeOrdersReviewSupplierName(internalEm), internalEm);
  assert.equal(normalizeOrdersReviewSupplierName(internalNbsp), internalNbsp);
  assert.equal(normalizeOrdersReviewSupplierName(internalEm), internalEm);
});

test("soft empty, controls, and non-strings fail closed for Orders review supplier names", () => {
  assert.equal(normalizeOrdersReviewSupplierName(undefined), null);
  assert.equal(normalizeOrdersReviewSupplierName(null), null);
  assert.equal(normalizeOrdersReviewSupplierName(""), null);
  assert.equal(normalizeOrdersReviewSupplierName("   "), null);
  assert.equal(normalizeOrdersReviewSupplierName(123 as unknown as string), null);
  assert.equal(normalizeOrdersReviewSupplierName(`\u0001${supplierName}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizeOrdersReviewSupplierName(`${supplierName}\t`), supplierName);
  assert.equal(normalizeOrdersReviewSupplierName(`${supplierName}\u0007`), null);
  assert.equal(normalizeOrdersReviewSupplierName(em), null);
});

test("Orders review bypass proof: empty and Unicode-only-space names soft-null to localized none", () => {
  // Prior always-pass-name path still rendered blank-looking supplierName Text /
  // pending title.
  assert.equal(normalizeOrdersReviewSupplierName(""), null);
  assert.equal(normalizeOrdersReviewSupplierName(em), null);
  assert.equal(normalizeOrdersReviewSupplierName(nbsp), null);
  assert.match(
    ordersSource,
    /normalizeOrdersReviewSupplierName\(supplierName\)\s*\|\|\s*t\("orders\.review\.supplierName\.none"\)/
  );
  assert.match(
    ordersSource,
    /normalizeOrdersReviewSupplierName\(\s*groupedRecommendations\[0\]\?\.supplierName\s*\)\s*\|\|\s*t\("orders\.review\.supplierName\.none"\)/
  );
});

test("Orders review supplier-name identity refuses Unicode inventing equality", () => {
  const padded = `${em}${supplierName}${em}`;
  assert.notEqual(asciiTrimOrdersReviewSupplierName(padded), padded.trim());
  assert.equal(normalizeOrdersReviewSupplierName(padded), null);
  assert.equal(normalizeOrdersReviewSupplierName(`\t${supplierName}\n`), supplierName);
});
