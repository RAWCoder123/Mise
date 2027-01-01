import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiTrimInventoryDetailItemName,
  canonicalizeInventoryDetailItemName,
  normalizeInventoryDetailItemName
} from "../services/domain/presentationInventoryDetailItemNameIdentity";

const identitySource = readFileSync(
  new URL("../services/domain/presentationInventoryDetailItemNameIdentity.ts", import.meta.url),
  "utf8"
);
const inventoryUiSource = readFileSync(
  new URL("../app/inventory/[id].tsx", import.meta.url),
  "utf8"
);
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

const itemName = "Roma Tomatoes";
const accentedItemName = "Café Beans";
const FALLBACK = "Inventory item";

test("MISE-005VI pins Inventory detail Screen title item_name to ASCII C", () => {
  assert.match(identitySource, /MISE-005VI/);
  assert.match(inventoryUiSource, /MISE-005VI/);

  assert.match(
    identitySource,
    /export function asciiTrimInventoryDetailItemName\(value: string\) \{\s*return value\.replace\(\/\^\[ \\t\\n\\r\\f\\v\]\+/
  );
  assert.ok(identitySource.includes("/[\\u0000-\\u001f\\u007f]/"));
  // Single-line name tips preserve NBSP — do not fold into plain space.
  assert.ok(!identitySource.includes('.replace(/\\u00a0/g, " ")'));
  const trimFn = identitySource.slice(
    identitySource.indexOf("export function asciiTrimInventoryDetailItemName("),
    identitySource.indexOf("function hasControlCharacters(")
  );
  assert.doesNotMatch(trimFn, /\.trim\(\)/);
  assert.doesNotMatch(trimFn, /\\s/);
  assert.doesNotMatch(trimFn, /\.toLowerCase\(\)/);

  assert.match(
    inventoryUiSource,
    /from "\.\.\/\.\.\/services\/domain\/presentationInventoryDetailItemNameIdentity"/
  );
  assert.match(
    inventoryUiSource,
    /normalizeInventoryDetailItemName\(item\?\.item_name\)\s*\|\|\s*t\("inventory\.detail\.title"\)/
  );
  assert.doesNotMatch(
    inventoryUiSource,
    /item\?\.item_name \?\? t\("inventory\.detail\.title"\)/
  );

  // Leave sibling tips / modules alone on this tip.
  assert.doesNotMatch(identitySource, /from ["'].*ordersDetailTitleSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /from ["'].*ordersDetailEmailReviewHeaderIdentity/);
  assert.doesNotMatch(identitySource, /from ["'].*ordersDetailEmailReviewBodyIdentity/);
  assert.doesNotMatch(identitySource, /from ["'].*ordersDetailNoteNoneIdentity/);
  assert.doesNotMatch(identitySource, /from ["'].*homeStatusApprovalTitleIdentity/);
  assert.doesNotMatch(identitySource, /from ["'].*presentationSetupFallbackLabelIdentity/);
  assert.doesNotMatch(identitySource, /from ["'].*presentationWasteItemNameIdentity/);
  assert.doesNotMatch(identitySource, /from ["'].*presentationGmailSenderEmailIdentity/);
  assert.doesNotMatch(identitySource, /from ["'].*presentationOrdersGmailSenderIdentity/);
  assert.doesNotMatch(identitySource, /presentationInventoryDetailSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationInventoryHubItemNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationOrdersReviewSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationSupplierDraftCardSupplierNameIdentity/);
  assert.doesNotMatch(identitySource, /presentationRecommendationDecisionRowItemNameIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);

  // Do not rewrite other item_name interpolations on this screen. Soft-seq tip
  // adaptation: later tip soft-seq of #1052 / MISE-005WR owns Inventory detail
  // subtitle supplier_name ASCII C. Preserve that tip path rather than
  // requiring the older alone-OK raw subtitle / absence from draft #1017.
  assert.match(
    inventoryUiSource,
    /t\("inventory\.detail\.addAccessibility", \{\s*item: item\.item_name\s*\}\)/
  );
  assert.match(inventoryUiSource, /normalizeInventoryDetailSupplierName\(/);
  assert.match(
    inventoryUiSource,
    /normalizeInventoryDetailSupplierName\(\s*item\.supplier_name\s*\)\s*\|\|\s*t\("inventory\.detail\.supplierName\.none"\)/
  );
  assert.match(
    inventoryUiSource,
    /`\$\{inventoryDetailDisplaySupplierName\} · \$\{item\.category\}`/
  );
  assert.doesNotMatch(inventoryUiSource, /normalizeInventoryHubItemName/);
  assert.doesNotMatch(inventoryUiSource, /normalizeOrdersReviewSupplierName/);
  assert.doesNotMatch(inventoryUiSource, /normalizeSupplierDraftCardSupplierName/);
  assert.doesNotMatch(inventoryUiSource, /normalizeRecommendationDecisionRowItemName/);

  // Soft-seq tip adaptation: tip #1988 already owns Inventory hub item.item_name
  // ASCII C, Orders review supplier_name ASCII C, RecommendationDecisionRow
  // item_name ASCII C, Orders hub notice item_name ASCII C, Create Task /
  // Daily Brief / Daily Report / Home ASCII-C pins, POS/Gmail
  // connection-failure StatusNotice titles, pilot-readiness one-tap gate, and
  // purchase-authority recovery chrome. Preserve those tip paths rather than
  // requiring older alone-OK raw pass-throughs from draft #1017.
  assert.match(inventoryHubSource, /normalizeInventoryHubItemName\(/);
  assert.match(
    inventoryHubSource,
    /normalizeInventoryHubItemName\(item\.item_name\)\s*\|\|\s*t\("inventory\.row\.itemName\.none"\)/
  );
  assert.doesNotMatch(inventoryHubSource, /normalizeInventoryDetailItemName/);
  assert.doesNotMatch(inventoryHubSource, /presentationInventoryDetailItemNameIdentity/);
  assert.match(ordersSource, /normalizeOrdersReviewSupplierName\(/);
  assert.match(ordersSource, /normalizeOrdersHubNoticeItemName\(/);
  assert.doesNotMatch(ordersSource, /normalizeInventoryDetailItemName/);
  assert.doesNotMatch(ordersSource, /presentationInventoryDetailItemNameIdentity/);
  assert.match(
    recommendationRowSource,
    /normalizeRecommendationDecisionRowItemName\(recommendation\.item_name\)\s*\|\|\s*t\("orders\.recommendation\.itemName\.none"\)/
  );
  assert.doesNotMatch(recommendationRowSource, /normalizeInventoryDetailItemName/);
  assert.doesNotMatch(recommendationRowSource, /presentationInventoryDetailItemNameIdentity/);
  assert.doesNotMatch(supplierDraftCardSource, /normalizeInventoryDetailItemName/);
  assert.doesNotMatch(supplierDraftCardSource, /presentationInventoryDetailItemNameIdentity/);
  assert.match(homeSource, /normalizeHomeGreetingRestaurantName\(/);
  assert.match(homeSource, /normalizeHomeStatusLowStockItemName\(/);
  assert.match(homeSource, /normalizeHomeStatusApprovalTitle\(/);
  assert.match(homeSource, /home\.alert\.posSync\.title/);
  assert.match(homeSource, /home\.alert\.gmailSync\.title/);
  assert.match(homeSource, /resolvePurchaseAuthorityBlockerRecovery\(/);
  assert.doesNotMatch(homeSource, /normalizeInventoryDetailItemName/);
  assert.doesNotMatch(homeSource, /presentationInventoryDetailItemNameIdentity/);
});

test("ASCII C title prep keeps ordinary item_name display stable", () => {
  assert.equal(asciiTrimInventoryDetailItemName(`  ${itemName}  `), itemName);
  assert.equal(asciiTrimInventoryDetailItemName(`\t${itemName}\n`), itemName);
  assert.equal(canonicalizeInventoryDetailItemName(`  ${itemName}  `), itemName);
  assert.equal(normalizeInventoryDetailItemName(`  ${itemName}  `), itemName);
  assert.equal(normalizeInventoryDetailItemName(accentedItemName), accentedItemName);
});

test("Unicode-only space and empty string bypass inventory.detail.title via ?? until ASCII C soft-null restores it", () => {
  const emOnly = "\u2003";
  const nbspOnly = "\u00a0";
  const paddedSpaces = "   ";
  const empty = "";

  // Prior `??` bypass proofs (weaker than `||`, but still skips title fallback).
  assert.equal(emOnly ?? FALLBACK, emOnly);
  assert.notEqual(emOnly ?? FALLBACK, FALLBACK);
  assert.equal(empty ?? FALLBACK, empty);
  assert.notEqual(empty ?? FALLBACK, FALLBACK);

  assert.equal(normalizeInventoryDetailItemName(emOnly), null);
  assert.equal(normalizeInventoryDetailItemName(emOnly) || FALLBACK, FALLBACK);
  assert.equal(normalizeInventoryDetailItemName(nbspOnly), null);
  assert.equal(normalizeInventoryDetailItemName(paddedSpaces), null);
  assert.equal(normalizeInventoryDetailItemName(empty), null);
  assert.equal(normalizeInventoryDetailItemName(null), null);
  assert.equal(normalizeInventoryDetailItemName(undefined), null);
  assert.equal(normalizeInventoryDetailItemName(null) || FALLBACK, FALLBACK);
});

test("NBSP/em-space padding cannot invent clean Inventory detail title item_name display", () => {
  const emName = `\u2003${itemName}\u2003`;
  const nbspName = `\u00a0${itemName}\u00a0`;

  // Inventing proof on Unicode trim.
  assert.equal(emName.trim(), itemName);
  assert.equal(nbspName.trim(), itemName);

  // Name tips preserve NBSP: ASCII trim leaves Unicode padding alone.
  assert.equal(asciiTrimInventoryDetailItemName(emName), emName);
  assert.equal(asciiTrimInventoryDetailItemName(nbspName), nbspName);

  // Soft-null refuses to invent clean item_name Screen title display.
  assert.equal(canonicalizeInventoryDetailItemName(emName), null);
  assert.equal(canonicalizeInventoryDetailItemName(nbspName), null);
  assert.equal(normalizeInventoryDetailItemName(emName), null);
  assert.equal(normalizeInventoryDetailItemName(nbspName), null);
  assert.equal(normalizeInventoryDetailItemName(emName) || FALLBACK, FALLBACK);
  assert.equal(normalizeInventoryDetailItemName(nbspName) || FALLBACK, FALLBACK);
});

test("Unsafe single-line controls soft-null for Inventory detail title item_name display", () => {
  assert.equal(normalizeInventoryDetailItemName(`${itemName}\u0000`), null);
  assert.equal(normalizeInventoryDetailItemName(`\u0007${itemName}`), null);
  assert.equal(normalizeInventoryDetailItemName(`${itemName}\u007f`), null);
  // Single-line titles reject embedded LF/CR (unlike multiline note/body tips).
  assert.equal(normalizeInventoryDetailItemName(`${itemName}\nnext`), null);
  assert.equal(normalizeInventoryDetailItemName(`${itemName}\rmore`), null);
  // Trailing ASCII whitespace still trims clean.
  assert.equal(normalizeInventoryDetailItemName(`${itemName}\t`), itemName);
  assert.equal(normalizeInventoryDetailItemName("Roma Tomatoes"), itemName);
});
