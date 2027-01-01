import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiTrimSupplierDraftCardSupplierName,
  canonicalizeSupplierDraftCardSupplierName,
  normalizeSupplierDraftCardSupplierName
} from "../services/domain/presentationSupplierDraftCardSupplierNameIdentity";

const identitySource = readFileSync(
  new URL("../services/domain/presentationSupplierDraftCardSupplierNameIdentity.ts", import.meta.url),
  "utf8"
);
const cardSource = readFileSync(new URL("../components/SupplierDraftCard.tsx", import.meta.url), "utf8");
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

const supplierName = "Sysco";
const em = "\u2003";
const nbsp = "\u00a0";

test("MISE-005WP pins SupplierDraftCard supplier_name to ASCII C", () => {
  assert.match(identitySource, /MISE-005WP/);
  assert.match(cardSource, /MISE-005WP/);

  assert.match(
    identitySource,
    /export function asciiTrimSupplierDraftCardSupplierName\(value: string\) \{\s*return value\.replace\(\/\^\[ \\t\\n\\r\\f\\v\]\+/
  );
  assert.ok(identitySource.includes("/[\\u0000-\\u001f\\u007f]/"));
  // Single-line name tips preserve NBSP — do not fold into plain space.
  assert.ok(!identitySource.includes('.replace(/\\u00a0/g, " ")'));
  const trimFn = identitySource.slice(
    identitySource.indexOf("export function asciiTrimSupplierDraftCardSupplierName("),
    identitySource.indexOf("function hasControlCharacters(")
  );
  assert.doesNotMatch(trimFn, /\.trim\(\)/);
  assert.doesNotMatch(trimFn, /\\s/);
  assert.doesNotMatch(trimFn, /\.toLowerCase\(\)/);

  assert.match(
    cardSource,
    /from "\.\.\/services\/domain\/presentationSupplierDraftCardSupplierNameIdentity"/
  );
  assert.match(cardSource, /normalizeSupplierDraftCardSupplierName\(/);
  assert.match(
    cardSource,
    /normalizeSupplierDraftCardSupplierName\(order\.supplier_name\)\s*\|\|\s*t\("orders\.card\.supplier\.none"\)/
  );
  assert.doesNotMatch(
    cardSource,
    /<Text style=\{styles\.supplierName\} numberOfLines=\{1\}>\s*\{order\.supplier_name\}\s*<\/Text>/
  );

  assert.match(catalogSource, /"orders\.card\.supplier\.none": "Supplier"/);
  assert.match(catalogSource, /"orders\.card\.supplier\.none": "Proveedor"/);
  assert.match(catalogSource, /"orders\.card\.supplier\.none": "供应商"/);

  // Leave line item names as raw presentation pass-through on this tip.
  assert.match(cardSource, /\{line\.itemName\}/);

  // Leave Orders detail title / draft-order / line-label tips alone.
  assert.doesNotMatch(cardSource, /normalizeOrdersDetailTitleSupplierName/);
  assert.doesNotMatch(cardSource, /normalizeOrdersReviewSupplierName/);
  assert.doesNotMatch(cardSource, /normalizeInventoryDetailSupplierName/);
  assert.doesNotMatch(identitySource, /presentationOrdersDetailTitleSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationDraftOrderSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationOrdersReviewSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationInventoryDetailSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationInventoryDetailItemNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationRecommendationDecisionRowItemNameIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);

  // Soft-seq tip adaptation: tip already owns Inventory detail supplier_name /
  // item_name, Orders review / hub notice, RecommendationDecisionRow, Inventory
  // hub, and Home ASCII-C pins. Preserve those tip paths rather than requiring
  // older alone-OK raw pass-throughs from draft #1050.
  assert.match(
    inventoryDetailSource,
    /normalizeInventoryDetailSupplierName\(\s*item\.supplier_name\s*\)\s*\|\|\s*t\("inventory\.detail\.supplierName\.none"\)/
  );
  assert.match(
    inventoryDetailSource,
    /normalizeInventoryDetailItemName\(item\?\.item_name\)\s*\|\|\s*t\("inventory\.detail\.title"\)/
  );
  assert.doesNotMatch(inventoryDetailSource, /normalizeSupplierDraftCardSupplierName/);
  assert.doesNotMatch(inventoryDetailSource, /presentationSupplierDraftCardSupplierNameIdentity/);
  assert.match(inventoryHubSource, /normalizeInventoryHubItemName\(/);
  assert.doesNotMatch(inventoryHubSource, /normalizeSupplierDraftCardSupplierName/);
  assert.match(ordersSource, /normalizeOrdersReviewSupplierName\(/);
  assert.match(ordersSource, /normalizeOrdersHubNoticeItemName\(/);
  assert.doesNotMatch(ordersSource, /normalizeSupplierDraftCardSupplierName/);
  assert.match(
    recommendationRowSource,
    /normalizeRecommendationDecisionRowItemName\(recommendation\.item_name\)\s*\|\|\s*t\("orders\.recommendation\.itemName\.none"\)/
  );
  assert.doesNotMatch(recommendationRowSource, /normalizeSupplierDraftCardSupplierName/);
  assert.match(homeSource, /normalizeHomeGreetingRestaurantName\(/);
  assert.match(homeSource, /normalizeHomeStatusLowStockItemName\(/);
  assert.match(homeSource, /normalizeHomeStatusApprovalTitle\(/);
  assert.match(homeSource, /home\.alert\.posSync\.title/);
  assert.match(homeSource, /home\.alert\.gmailSync\.title/);
  assert.match(homeSource, /resolvePurchaseAuthorityBlockerRecovery\(/);
  assert.doesNotMatch(homeSource, /normalizeSupplierDraftCardSupplierName/);
  assert.doesNotMatch(homeSource, /presentationSupplierDraftCardSupplierNameIdentity/);

  assert.equal(normalizeSupplierDraftCardSupplierName(supplierName), supplierName);
  assert.equal(normalizeSupplierDraftCardSupplierName(` ${supplierName} `), supplierName);
  assert.equal(
    normalizeSupplierDraftCardSupplierName(`Proveedor ${supplierName}`),
    `Proveedor ${supplierName}`
  );
});

test("Unicode padding invents via trim and is soft-nulled for SupplierDraftCard supplier names", () => {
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
  assert.equal(asciiTrimSupplierDraftCardSupplierName(padded), padded);
  assert.equal(canonicalizeSupplierDraftCardSupplierName(padded), null);
  assert.equal(canonicalizeSupplierDraftCardSupplierName(nbspName), null);
  assert.equal(normalizeSupplierDraftCardSupplierName(padded), null);
  assert.equal(normalizeSupplierDraftCardSupplierName(nbspName), null);
  assert.equal(normalizeSupplierDraftCardSupplierName(padded) || "FALLBACK", "FALLBACK");

  // Internal Unicode spaces are not stripped; they remain durable content.
  assert.equal(canonicalizeSupplierDraftCardSupplierName(internalEm), internalEm);
  assert.equal(normalizeSupplierDraftCardSupplierName(internalNbsp), internalNbsp);
  assert.equal(normalizeSupplierDraftCardSupplierName(internalEm), internalEm);
});

test("soft empty, controls, and non-strings fail closed for SupplierDraftCard supplier names", () => {
  assert.equal(normalizeSupplierDraftCardSupplierName(undefined), null);
  assert.equal(normalizeSupplierDraftCardSupplierName(null), null);
  assert.equal(normalizeSupplierDraftCardSupplierName(""), null);
  assert.equal(normalizeSupplierDraftCardSupplierName("   "), null);
  assert.equal(normalizeSupplierDraftCardSupplierName(123 as unknown as string), null);
  assert.equal(normalizeSupplierDraftCardSupplierName(`\u0001${supplierName}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizeSupplierDraftCardSupplierName(`${supplierName}\t`), supplierName);
  assert.equal(normalizeSupplierDraftCardSupplierName(`${supplierName}\u0007`), null);
  assert.equal(normalizeSupplierDraftCardSupplierName(em), null);
});

test("SupplierDraftCard bypass proof: empty and Unicode-only-space names soft-null to localized none", () => {
  // Prior always-pass-name path still rendered blank-looking supplierName Text.
  assert.equal(normalizeSupplierDraftCardSupplierName(""), null);
  assert.equal(normalizeSupplierDraftCardSupplierName(em), null);
  assert.equal(normalizeSupplierDraftCardSupplierName(nbsp), null);
  assert.match(
    cardSource,
    /normalizeSupplierDraftCardSupplierName\(order\.supplier_name\)\s*\|\|\s*t\("orders\.card\.supplier\.none"\)/
  );
});

test("SupplierDraftCard supplier-name identity refuses Unicode inventing equality", () => {
  const padded = `${em}${supplierName}${em}`;
  assert.notEqual(asciiTrimSupplierDraftCardSupplierName(padded), padded.trim());
  assert.equal(normalizeSupplierDraftCardSupplierName(padded), null);
  assert.equal(normalizeSupplierDraftCardSupplierName(`\t${supplierName}\n`), supplierName);
});
