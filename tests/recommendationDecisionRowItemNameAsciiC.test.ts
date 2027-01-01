import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiTrimRecommendationDecisionRowItemName,
  canonicalizeRecommendationDecisionRowItemName,
  normalizeRecommendationDecisionRowItemName
} from "../services/domain/presentationRecommendationDecisionRowItemNameIdentity";

const identitySource = readFileSync(
  new URL(
    "../services/domain/presentationRecommendationDecisionRowItemNameIdentity.ts",
    import.meta.url
  ),
  "utf8"
);
const rowSource = readFileSync(
  new URL("../components/RecommendationDecisionRow.tsx", import.meta.url),
  "utf8"
);
const catalogSource = readFileSync(new URL("../i18n/catalog.ts", import.meta.url), "utf8");
const ordersSource = readFileSync(
  new URL("../app/(tabs)/orders.tsx", import.meta.url),
  "utf8"
);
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

const itemName = "Roma Tomatoes";
const em = "\u2003";
const nbsp = "\u00a0";

test("MISE-005WU pins RecommendationDecisionRow item_name to ASCII C", () => {
  assert.match(identitySource, /MISE-005WU/);
  assert.match(rowSource, /MISE-005WU/);

  assert.match(
    identitySource,
    /export function asciiTrimRecommendationDecisionRowItemName\(value: string\) \{\s*return value\.replace\(\/\^\[ \\t\\n\\r\\f\\v\]\+/
  );

  assert.match(
    rowSource,
    /from "\.\.\/services\/domain\/presentationRecommendationDecisionRowItemNameIdentity"/
  );
  assert.match(rowSource, /normalizeRecommendationDecisionRowItemName\(/);
  assert.match(
    rowSource,
    /normalizeRecommendationDecisionRowItemName\(recommendation\.item_name\)\s*\|\|\s*t\("orders\.recommendation\.itemName\.none"\)/
  );
  assert.doesNotMatch(
    rowSource,
    /<Text style=\{styles\.itemName\}>\{recommendation\.item_name\}<\/Text>/
  );
  assert.match(
    rowSource,
    /t\("orders\.readiness\.reviewSetupAccessibility", \{\s*item: itemName\s*\}\)/
  );
  assert.match(
    rowSource,
    /t\("orders\.recommendation\.approveAccessibility", \{\s*item: itemName\s*\}\)/
  );
  assert.match(
    rowSource,
    /t\("orders\.recommendation\.dismissAccessibility", \{\s*item: itemName\s*\}\)/
  );

  assert.match(catalogSource, /"orders\.recommendation\.itemName\.none": "Item"/);
  assert.match(catalogSource, /"orders\.recommendation\.itemName\.none": "Artículo"/);
  assert.match(catalogSource, /"orders\.recommendation\.itemName\.none": "商品"/);

  // Leave sibling supplier_name / inventory item_name / draft-line / notice tips alone.
  assert.doesNotMatch(rowSource, /normalizeOrdersHubNoticeItemName/);
  assert.doesNotMatch(rowSource, /normalizeOrdersReviewSupplierName/);
  assert.doesNotMatch(rowSource, /normalizeInventoryDetailItemName/);
  assert.doesNotMatch(rowSource, /normalizeInventoryDetailSupplierName/);
  assert.doesNotMatch(rowSource, /normalizeSupplierDraftCardSupplierName/);
  assert.doesNotMatch(rowSource, /normalizeSupplierDraftLine/);
  assert.doesNotMatch(rowSource, /normalizeInventoryHubItemName/);
  assert.doesNotMatch(identitySource, /presentationOrdersHubNoticeItemNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationOrdersReviewSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationInventoryDetailItemNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationInventoryDetailSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationSupplierDraftCardSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationSupplierDraftLineIdentity/);
  assert.doesNotMatch(identitySource, /presentationInventoryHubItemNameIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);

  // Leave reason free-text and unit presentation on raw recommendation fields.
  assert.match(rowSource, /\{recommendation\.reason\}/);
  assert.match(rowSource, /unit: recommendation\.unit/);

  // Soft-seq tip adaptation: tip #1986 already owns Orders hub notice item_name
  // ASCII C, Create Task list display body ASCII C, Daily Brief missingData
  // item ASCII C, Daily Report signal.line / sales top itemName ASCII C,
  // Inventory hub item.item_name ASCII C, Home greeting / StatusNotice /
  // ApprovalsSection ASCII-C pins, POS/Gmail connection-failure StatusNotice
  // titles, pilot-readiness one-tap gate, and purchase-authority recovery
  // chrome. Preserve those tip paths rather than requiring older alone-OK raw
  // pass-throughs from draft #1055.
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
  assert.match(createTaskSource, /normalizeCreateTaskListDisplayBody\(/);
  assert.match(
    createTaskSource,
    /listBody \|\| t\("operatorTasks\.list\.body\.none"\)/
  );
  assert.doesNotMatch(createTaskSource, /normalizeRecommendationDecisionRowItemName/);
  assert.doesNotMatch(createTaskSource, /presentationRecommendationDecisionRowItemNameIdentity/);
  assert.match(dailyBriefBoardSource, /normalizeDailyBriefMissingDataItem\(/);
  assert.match(
    dailyBriefBoardSource,
    /normalizeDailyBriefMissingDataItem\(item\)\s*\|\|\s*\n?\s*t\("dailyBrief\.missingData\.item\.none"\)/
  );
  assert.doesNotMatch(dailyBriefBoardSource, /normalizeRecommendationDecisionRowItemName/);
  assert.doesNotMatch(dailyBriefBoardSource, /presentationRecommendationDecisionRowItemNameIdentity/);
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
  assert.doesNotMatch(dailyReportSource, /normalizeRecommendationDecisionRowItemName/);
  assert.doesNotMatch(dailyReportSource, /presentationRecommendationDecisionRowItemNameIdentity/);
  assert.match(inventoryHubSource, /normalizeInventoryHubItemName\(/);
  assert.match(
    inventoryHubSource,
    /normalizeInventoryHubItemName\(item\.item_name\)\s*\|\|\s*t\("inventory\.row\.itemName\.none"\)/
  );
  assert.doesNotMatch(inventoryHubSource, /normalizeRecommendationDecisionRowItemName/);
  assert.doesNotMatch(inventoryHubSource, /presentationRecommendationDecisionRowItemNameIdentity/);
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
  assert.doesNotMatch(homeSource, /normalizeRecommendationDecisionRowItemName/);
  assert.doesNotMatch(homeSource, /presentationRecommendationDecisionRowItemNameIdentity/);

  // Preserve tip purchase-authority recovery chrome already on the row.
  assert.match(rowSource, /resolvePurchaseAuthorityBlockerRecovery\(/);
  assert.match(rowSource, /purchaseAuthorityBlockerMessageKey\(/);
  assert.match(rowSource, /setupBlocked && !approvalBlocked/);

  const identityCode = identitySource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(identityCode, /presentationOrdersHubNoticeItemNameIdentity/);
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

  assert.equal(normalizeRecommendationDecisionRowItemName(itemName), itemName);
  assert.equal(normalizeRecommendationDecisionRowItemName(` ${itemName} `), itemName);
  assert.equal(
    normalizeRecommendationDecisionRowItemName(`Artículo ${itemName}`),
    `Artículo ${itemName}`
  );
});

test("Unicode padding invents via trim and is soft-nulled for RecommendationDecisionRow item names", () => {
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
  assert.equal(asciiTrimRecommendationDecisionRowItemName(padded), padded);
  assert.equal(canonicalizeRecommendationDecisionRowItemName(padded), null);
  assert.equal(canonicalizeRecommendationDecisionRowItemName(nbspName), null);
  assert.equal(normalizeRecommendationDecisionRowItemName(padded), null);
  assert.equal(normalizeRecommendationDecisionRowItemName(nbspName), null);
  assert.equal(normalizeRecommendationDecisionRowItemName(padded) || "FALLBACK", "FALLBACK");

  // Internal Unicode spaces are not stripped; they remain durable content.
  assert.equal(canonicalizeRecommendationDecisionRowItemName(internalEm), internalEm);
  assert.equal(normalizeRecommendationDecisionRowItemName(internalNbsp), internalNbsp);
  assert.equal(normalizeRecommendationDecisionRowItemName(internalEm), internalEm);
});

test("soft empty, controls, and non-strings fail closed for RecommendationDecisionRow item names", () => {
  assert.equal(normalizeRecommendationDecisionRowItemName(undefined), null);
  assert.equal(normalizeRecommendationDecisionRowItemName(null), null);
  assert.equal(normalizeRecommendationDecisionRowItemName(""), null);
  assert.equal(normalizeRecommendationDecisionRowItemName("   "), null);
  assert.equal(normalizeRecommendationDecisionRowItemName(123 as unknown as string), null);
  assert.equal(normalizeRecommendationDecisionRowItemName(`\u0001${itemName}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizeRecommendationDecisionRowItemName(`${itemName}\t`), itemName);
  assert.equal(normalizeRecommendationDecisionRowItemName(`${itemName}\u0007`), null);
  assert.equal(normalizeRecommendationDecisionRowItemName(em), null);
});

test("RecommendationDecisionRow bypass proof: empty and Unicode-only-space names soft-null to localized none", () => {
  // Prior always-pass-name path still rendered blank-looking item identity
  // on the itemName Text and a11y interpolations.
  assert.equal(normalizeRecommendationDecisionRowItemName(""), null);
  assert.equal(normalizeRecommendationDecisionRowItemName(em), null);
  assert.equal(normalizeRecommendationDecisionRowItemName(nbsp), null);
  assert.match(
    rowSource,
    /normalizeRecommendationDecisionRowItemName\(recommendation\.item_name\)\s*\|\|\s*t\("orders\.recommendation\.itemName\.none"\)/
  );
});

test("RecommendationDecisionRow item-name identity refuses Unicode inventing equality", () => {
  const padded = `${em}${itemName}${em}`;
  assert.notEqual(asciiTrimRecommendationDecisionRowItemName(padded), padded.trim());
  assert.equal(normalizeRecommendationDecisionRowItemName(padded), null);
  assert.equal(normalizeRecommendationDecisionRowItemName(`\t${itemName}\n`), itemName);
});
