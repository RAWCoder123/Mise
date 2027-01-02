import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiTrimHomeStatusLowStockItemName,
  canonicalizeHomeStatusLowStockItemName,
  normalizeHomeStatusLowStockItemName
} from "../services/domain/presentationHomeStatusLowStockItemNameIdentity";

const identitySource = readFileSync(
  new URL(
    "../services/domain/presentationHomeStatusLowStockItemNameIdentity.ts",
    import.meta.url
  ),
  "utf8"
);
const homeSource = readFileSync(new URL("../app/(tabs)/home.tsx", import.meta.url), "utf8");
const catalogSource = readFileSync(new URL("../i18n/catalog.ts", import.meta.url), "utf8");
const operatingBriefSource = readFileSync(
  new URL("../services/domain/operatingBrief.ts", import.meta.url),
  "utf8"
);

const itemName = "Chicken Breast";
const em = "\u2003";
const nbsp = "\u00a0";

test("MISE-005ZT pins Home StatusNotice low-stock itemName to ASCII C", () => {
  assert.match(identitySource, /MISE-005ZT/);
  assert.match(homeSource, /MISE-005ZT/);

  assert.match(
    identitySource,
    /export function asciiTrimHomeStatusLowStockItemName\(value: string\) \{\s*return value\.replace\(\/\^\[ \\t\\n\\r\\f\\v\]\+/
  );

  assert.match(
    homeSource,
    /from "\.\.\/\.\.\/services\/domain\/presentationHomeStatusLowStockItemNameIdentity"/
  );
  assert.match(homeSource, /normalizeHomeStatusLowStockItemName\(/);
  assert.match(
    homeSource,
    /normalizeHomeStatusLowStockItemName\(primaryMenuRisk\.itemName\)\s*\|\|\s*\n?\s*t\("home\.alert\.lowStock\.itemName\.none"\)/
  );

  assert.match(catalogSource, /"home\.alert\.lowStock\.itemName\.none": "Item"/);
  assert.match(catalogSource, /"home\.alert\.lowStock\.itemName\.none": "Artículo"/);
  assert.match(catalogSource, /"home\.alert\.lowStock\.itemName\.none": "商品"/);

  // Inventing path still embeds raw inventory item_name into menuRisks.itemName.
  assert.match(operatingBriefSource, /itemName:\s*item\.item_name/);

  // Soft-seq tip adaptation: tip #1978 already owns StatusNotice topRisk /
  // summary / whyItMatters / approval titles, ApprovalsSection whyItMatters /
  // recommendedAction / card.title / approve-button a11y ASCII C, Home
  // POS/Gmail connection-failure StatusNotice titles, and pilot-readiness /
  // purchase-authority recovery chrome. Preserve those paths rather than
  // requiring the older alone-OK StatusNotice shape from draft #1178.
  assert.match(homeSource, /normalizeHomeStatusTopRisk\(/);
  assert.doesNotMatch(homeSource, /brief\.restaurantStatus\.topRisk\?\.trim\(\)/);
  assert.match(homeSource, /normalizeHomeStatusRestaurantSummary\(/);
  assert.match(homeSource, /normalizeHomeStatusWhyItMatters\(/);
  assert.match(homeSource, /normalizeHomeStatusApprovalTitle\(/);
  assert.match(homeSource, /normalizeHomeApprovalsWhyItMatters\(/);
  assert.match(homeSource, /normalizeHomeApprovalsRecommendedAction\(/);
  assert.match(homeSource, /normalizeHomeApprovalsCardTitle\(/);
  assert.match(homeSource, /normalizeHomeApprovalsApproveButtonTitle\(/);
  assert.match(homeSource, /home\.alert\.posSync\.title/);
  assert.match(homeSource, /home\.alert\.gmailSync\.title/);
  assert.match(
    homeSource,
    /const canOneTap = Boolean\(card\.recommendationId\) && canOneTapRecommend;/
  );
  assert.match(homeSource, /resolvePurchaseAuthorityBlockerRecovery\(/);

  // Soft-seq tip adaptation: stacked Home greeting restaurant.name ASCII C
  // (#1044 soft-seq) now soft-nulls the greeting subtext path.
  assert.match(homeSource, /normalizeHomeGreetingRestaurantName\(/);
  assert.match(homeSource, /t\("home\.greeting\.subtext\.none"\)/);

  const identityCode = identitySource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(identityCode, /homeStatusTopRiskIdentity/);
  assert.doesNotMatch(identityCode, /homeStatusRestaurantSummaryIdentity/);
  assert.doesNotMatch(identityCode, /homeStatusWhyItMattersIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsWhyItMattersIdentity/);
  assert.doesNotMatch(identityCode, /homeStatusApprovalTitleIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsRecommendedActionIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsCardTitleIdentity/);
  assert.doesNotMatch(identityCode, /presentationDailyReportSalesTopItemNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationInventoryHubItemNameIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);

  assert.equal(normalizeHomeStatusLowStockItemName(itemName), itemName);
  assert.equal(normalizeHomeStatusLowStockItemName(` ${itemName} `), itemName);
  assert.equal(
    normalizeHomeStatusLowStockItemName(`Artículo ${itemName}`),
    `Artículo ${itemName}`
  );
});

test("Unicode padding invents via trim and is soft-nulled for Home StatusNotice low-stock item names", () => {
  const padded = `${em}${itemName}${em}`;
  const nbspName = `${nbsp}${itemName}${nbsp}`;
  const internalEm = `Chicken${em}Breast`;
  const internalNbsp = `Chicken${nbsp}Breast`;

  // Inventing proof: Unicode trim would invent the clean item name.
  assert.equal(padded.trim(), itemName);
  assert.equal(nbspName.trim(), itemName);
  assert.equal(Boolean(padded), true);
  assert.equal(Boolean(nbspName), true);

  // ASCII C prep refuses that inventing equality.
  assert.equal(asciiTrimHomeStatusLowStockItemName(padded), padded);
  assert.equal(canonicalizeHomeStatusLowStockItemName(padded), null);
  assert.equal(canonicalizeHomeStatusLowStockItemName(nbspName), null);
  assert.equal(normalizeHomeStatusLowStockItemName(padded), null);
  assert.equal(normalizeHomeStatusLowStockItemName(nbspName), null);
  assert.equal(normalizeHomeStatusLowStockItemName(padded) || "FALLBACK", "FALLBACK");

  // Internal Unicode spaces are not stripped; they remain durable content.
  assert.equal(canonicalizeHomeStatusLowStockItemName(internalEm), internalEm);
  assert.equal(normalizeHomeStatusLowStockItemName(internalNbsp), internalNbsp);
  assert.equal(normalizeHomeStatusLowStockItemName(internalEm), internalEm);
});

test("soft empty, controls, and non-strings fail closed for Home StatusNotice low-stock item names", () => {
  assert.equal(normalizeHomeStatusLowStockItemName(undefined), null);
  assert.equal(normalizeHomeStatusLowStockItemName(null), null);
  assert.equal(normalizeHomeStatusLowStockItemName(""), null);
  assert.equal(normalizeHomeStatusLowStockItemName("   "), null);
  assert.equal(normalizeHomeStatusLowStockItemName(123 as unknown as string), null);
  assert.equal(normalizeHomeStatusLowStockItemName(`\u0001${itemName}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizeHomeStatusLowStockItemName(`${itemName}\t`), itemName);
  assert.equal(normalizeHomeStatusLowStockItemName(`${itemName}\u0007`), null);
  assert.equal(normalizeHomeStatusLowStockItemName(em), null);
});

test("Home StatusNotice low-stock bypass proof: empty and Unicode-only-space names soft-null to localized none", () => {
  // Prior always-pass-name path still rendered blank-looking item identity
  // into home.alert.lowStock.itemTitle.
  assert.equal(normalizeHomeStatusLowStockItemName(""), null);
  assert.equal(normalizeHomeStatusLowStockItemName(em), null);
  assert.equal(normalizeHomeStatusLowStockItemName(nbsp), null);
  assert.match(
    homeSource,
    /normalizeHomeStatusLowStockItemName\(primaryMenuRisk\.itemName\)\s*\|\|\s*\n?\s*t\("home\.alert\.lowStock\.itemName\.none"\)/
  );
});

test("Home StatusNotice low-stock identity refuses Unicode inventing equality", () => {
  const padded = `${em}${itemName}${em}`;
  assert.notEqual(asciiTrimHomeStatusLowStockItemName(padded), padded.trim());
  assert.equal(normalizeHomeStatusLowStockItemName(padded), null);
  assert.equal(normalizeHomeStatusLowStockItemName(`\t${itemName}\n`), itemName);
});
