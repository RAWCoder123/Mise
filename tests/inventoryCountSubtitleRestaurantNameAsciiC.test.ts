import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiTrimInventoryCountSubtitleRestaurantName,
  canonicalizeInventoryCountSubtitleRestaurantName,
  normalizeInventoryCountSubtitleRestaurantName
} from "../services/domain/presentationInventoryCountSubtitleRestaurantNameIdentity";

const identitySource = readFileSync(
  new URL("../services/domain/presentationInventoryCountSubtitleRestaurantNameIdentity.ts", import.meta.url),
  "utf8"
);
const countSource = readFileSync(new URL("../app/inventory/count.tsx", import.meta.url), "utf8");
const supportSource = readFileSync(new URL("../app/settings/support.tsx", import.meta.url), "utf8");
const privacySource = readFileSync(new URL("../app/settings/privacy.tsx", import.meta.url), "utf8");
const insightsSource = readFileSync(new URL("../app/(tabs)/insights.tsx", import.meta.url), "utf8");
const inventorySource = readFileSync(new URL("../app/(tabs)/inventory.tsx", import.meta.url), "utf8");
const settingsSource = readFileSync(new URL("../app/(tabs)/settings.tsx", import.meta.url), "utf8");
const memorySource = readFileSync(new URL("../app/more/restaurant-memory.tsx", import.meta.url), "utf8");
const autonomySource = readFileSync(new URL("../app/settings/autonomy.tsx", import.meta.url), "utf8");
const activitySource = readFileSync(new URL("../app/more/activity.tsx", import.meta.url), "utf8");
const suppliersUiSource = readFileSync(
  new URL("../app/settings/suppliers.tsx", import.meta.url),
  "utf8"
);
const gmailUiSource = readFileSync(new URL("../app/settings/gmail.tsx", import.meta.url), "utf8");
const dailyReportSource = readFileSync(new URL("../app/more/daily-report.tsx", import.meta.url), "utf8");
const homeSource = readFileSync(new URL("../app/(tabs)/home.tsx", import.meta.url), "utf8");
const askMiseSource = readFileSync(new URL("../app/ask-mise.tsx", import.meta.url), "utf8");
const catalogSource = readFileSync(new URL("../i18n/catalog.ts", import.meta.url), "utf8");

const restaurantName = "Luna Bistro";
const em = "\u2003";
const nbsp = "\u00a0";

test("MISE-005WF pins Inventory Count subtitle restaurant.name to ASCII C", () => {
  assert.match(identitySource, /MISE-005WF/);
  assert.match(countSource, /MISE-005WF/);

  assert.match(
    identitySource,
    /export function asciiTrimInventoryCountSubtitleRestaurantName\(value: string\) \{\s*return value\.replace\(\/\^\[ \\t\\n\\r\\f\\v\]\+/
  );
  assert.ok(identitySource.includes("/[\\u0000-\\u001f\\u007f]/"));
  // Single-line restaurant-name tips preserve NBSP — do not fold into plain space.
  assert.ok(!identitySource.includes('.replace(/\\u00a0/g, " ")'));
  const trimFn = identitySource.slice(
    identitySource.indexOf("export function asciiTrimInventoryCountSubtitleRestaurantName("),
    identitySource.indexOf("function hasControlCharacters(")
  );
  assert.doesNotMatch(trimFn, /\.trim\(\)/);
  assert.doesNotMatch(trimFn, /\\s/);
  assert.doesNotMatch(trimFn, /\.toLowerCase\(\)/);

  assert.match(
    countSource,
    /from "\.\.\/\.\.\/services\/domain\/presentationInventoryCountSubtitleRestaurantNameIdentity"/
  );
  assert.match(countSource, /normalizeInventoryCountSubtitleRestaurantName\(/);
  assert.match(
    countSource,
    /inventoryCountSubtitleRestaurantName\s*\?\s*t\("inventory\.count\.subtitleRestaurant"/
  );
  assert.match(countSource, /restaurant: inventoryCountSubtitleRestaurantName/);
  assert.match(countSource, /: t\("inventory\.count\.subtitle"\)/);
  assert.doesNotMatch(
    countSource,
    /t\("inventory\.count\.subtitleRestaurant", \{\s*restaurant: restaurant\.name/
  );

  // Soft-seq tip invent leave-alone adaptation: tip already owns Support
  // Settings subtitle restaurant.name ASCII C (#2000 / soft-seq of #1039).
  // Preserve that tip path rather than requiring the older alone-OK raw
  // `signedIn && restaurant ? t("support.subtitleRestaurant", { restaurant: restaurant.name })` gate
  // from draft #1040.
  assert.match(supportSource, /normalizeSupportSubtitleRestaurantName\(/);
  assert.match(
    supportSource,
    /signedIn && restaurant && supportSubtitleRestaurantName\s*\?\s*t\("support\.subtitleRestaurant"/
  );
  assert.match(supportSource, /restaurant: supportSubtitleRestaurantName/);
  assert.doesNotMatch(
    supportSource,
    /signedIn && restaurant\s*\?\s*t\("support\.subtitleRestaurant", \{\s*restaurant: restaurant\.name/
  );
  assert.doesNotMatch(supportSource, /normalizeInventoryCountSubtitleRestaurantName/);

  // Soft-seq tip invent leave-alone adaptation: tip already owns Privacy
  // Settings subtitle restaurant.name ASCII C (#2001 / soft-seq of #1036).
  assert.match(privacySource, /normalizePrivacySubtitleRestaurantName\(/);
  assert.match(
    privacySource,
    /signedIn && restaurant && privacySubtitleRestaurantName\s*\?\s*t\("privacy\.subtitleRestaurant"/
  );
  assert.match(privacySource, /restaurant: privacySubtitleRestaurantName/);
  assert.doesNotMatch(
    privacySource,
    /signedIn && restaurant\s*\?\s*t\("privacy\.subtitleRestaurant", \{\s*restaurant: restaurant\.name/
  );
  assert.doesNotMatch(privacySource, /normalizeInventoryCountSubtitleRestaurantName/);

  // Soft-seq tip invent leave-alone adaptation: tip already owns Restaurant
  // Memory subtitle restaurant.name ASCII C (#1998 / soft-seq of #1042).
  assert.match(memorySource, /normalizeMemorySubtitleRestaurantName\(/);
  assert.match(
    memorySource,
    /restaurant && memorySubtitleRestaurantName\s*\?\s*t\("memory\.subtitle"/
  );
  assert.match(memorySource, /restaurant: memorySubtitleRestaurantName/);
  assert.doesNotMatch(
    memorySource,
    /restaurant\s*\?\s*t\("memory\.subtitle", \{\s*restaurant: restaurant\.name/
  );
  assert.doesNotMatch(memorySource, /normalizeInventoryCountSubtitleRestaurantName/);

  // Soft-seq tip invent leave-alone adaptation: tip already owns Autonomy
  // subtitle restaurant.name ASCII C (#1996 / soft-seq of #1043).
  assert.match(autonomySource, /normalizeAutonomySubtitleRestaurantName\(/);
  assert.match(
    autonomySource,
    /restaurant && autonomySubtitleRestaurantName\s*\?\s*t\("autonomy\.subtitle"/
  );
  assert.match(autonomySource, /restaurant: autonomySubtitleRestaurantName/);
  assert.doesNotMatch(
    autonomySource,
    /restaurant\s*\?\s*t\("autonomy\.subtitle", \{\s*restaurant: restaurant\.name/
  );
  assert.doesNotMatch(autonomySource, /normalizeInventoryCountSubtitleRestaurantName/);

  // Soft-seq tip invent leave-alone adaptation: tip already owns Activity
  // History subtitle restaurant.name ASCII C (#1999 / soft-seq of #1041).
  assert.match(activitySource, /normalizeActivitySubtitleRestaurantName\(/);
  assert.match(
    activitySource,
    /restaurant && activitySubtitleRestaurantName\s*\?\s*t\("activity\.subtitle"/
  );
  assert.match(activitySource, /restaurant: activitySubtitleRestaurantName/);
  assert.doesNotMatch(
    activitySource,
    /restaurant\s*\?\s*t\("activity\.subtitle", \{\s*restaurant: restaurant\.name/
  );
  assert.doesNotMatch(activitySource, /normalizeInventoryCountSubtitleRestaurantName/);

  // Soft-seq tip invent leave-alone adaptation: tip now owns Insights hub
  // subtitle restaurant.name ASCII C (#2003 / soft-seq of #1037).
  // Preserve that tip path rather than requiring the older alone-OK raw
  // `restaurant ? t("insights.subtitleRestaurantStyle", { restaurant: restaurant.name })` gate.
  assert.match(insightsSource, /normalizeInsightsSubtitleRestaurantName\(/);
  assert.match(
    insightsSource,
    /restaurant && insightsSubtitleRestaurantName\s*\?\s*t\("insights\.subtitleRestaurantStyle"/
  );
  assert.match(insightsSource, /restaurant: insightsSubtitleRestaurantName/);
  assert.doesNotMatch(
    insightsSource,
    /restaurant\s*\?\s*t\("insights\.subtitleRestaurantStyle", \{\s*restaurant: restaurant\.name/
  );
  assert.doesNotMatch(insightsSource, /normalizeInventoryCountSubtitleRestaurantName/);

  // Leave inventory hub subtitle alone (uses inventory.subtitle, not count tip).
  assert.match(inventorySource, /subtitle=\{t\("inventory\.subtitle"\)\}/);
  assert.doesNotMatch(
    inventorySource,
    /presentationInventoryCountSubtitleRestaurantNameIdentity/
  );
  assert.doesNotMatch(inventorySource, /inventory\.subtitleRestaurant/);

  // Soft-seq tip invent leave-alone adaptation: tip now owns Settings profile
  // restaurant.name ASCII C (soft-seq of #1021). Preserve that tip path rather
  // than requiring the older alone-OK raw
  // `restaurant?.name ?? t("settings.profile.noRestaurant")` gate.
  assert.match(settingsSource, /normalizeSettingsProfileRestaurantName\(/);
  assert.match(
    settingsSource,
    /normalizeSettingsProfileRestaurantName\(restaurant\?\.name\) \|\|\s*t\("settings\.profile\.noRestaurant"\)/
  );
  assert.doesNotMatch(
    settingsSource,
    /restaurant\?\.name \?\? t\("settings\.profile\.noRestaurant"\)/
  );

  // Soft-seq tip invent leave-alone adaptation: tip now owns Ask Mise
  // greeting restaurant.name ASCII C (#2005 / soft-seq of #1045).
  // Preserve that tip path rather than requiring the older alone-OK raw
  // `t("ask.greeting.body", { restaurant: restaurant.name })` gate.
  assert.match(askMiseSource, /normalizeAskMiseGreetingRestaurantName\(/);
  assert.match(
    askMiseSource,
    /askGreetingRestaurantName\s*\?\s*t\("ask\.greeting\.body"/
  );
  assert.doesNotMatch(
    askMiseSource,
    /t\("ask\.greeting\.body", \{\s*restaurant: restaurant\.name/
  );

  // Soft-seq tip adaptation: tip already owns Home greeting restaurant.name
  // ASCII C (#1980 / soft-seq of #1044), Autonomy rule supplierName ASCII C
  // (#1995 / soft-seq of #1066), Settings suppliers entry.supplierName /
  // recipient-email, Settings/Gmail sender_email (#1997 / soft-seq of #1019),
  // Daily Report supplier / sales top / signal.line, and Home ApprovalsSection
  // card.title. Preserve those tip paths rather than requiring older alone-OK
  // raw pass-throughs from draft #1040. Leave contested supplier draft line
  // labels alone.
  assert.match(homeSource, /normalizeHomeGreetingRestaurantName\(/);
  assert.match(
    homeSource,
    /homeGreetingRestaurantName\s*\?\s*t\("home\.greeting\.subtext", \{\s*restaurant: homeGreetingRestaurantName/
  );
  assert.doesNotMatch(
    homeSource,
    /t\("home\.greeting\.subtext", \{\s*restaurant: restaurant\.name\s*\}\)/
  );
  assert.match(homeSource, /resolvePurchaseAuthorityBlockerRecovery\(/);
  assert.match(
    homeSource,
    /normalizeHomeApprovalsCardTitle\(card\.title\)\s*\|\|\s*\n?\s*t\("home\.approvals\.cardTitle\.none"\)/
  );
  assert.doesNotMatch(
    homeSource,
    /<Text style=\{styles\.cardTitle\}>\{card\.title\}<\/Text>/
  );
  assert.doesNotMatch(homeSource, /normalizeInventoryCountSubtitleRestaurantName/);

  assert.match(
    autonomySource,
    /normalizeAutonomyRuleSupplierName\(rule\.supplierName\)\s*\|\|\s*\n?\s*t\("autonomy\.field\.supplier\.none"\)/
  );
  assert.doesNotMatch(autonomySource, /rule\.supplierName\s*\?\?\s*"—"/);
  assert.match(catalogSource, /"autonomy\.field\.supplier\.none": "—"/);
  assert.match(
    suppliersUiSource,
    /normalizeSettingsSuppliersEntrySupplierName\(entry\.supplierName\)\s*\|\|\s*t\("settings\.suppliers\.supplierName\.none"\)/
  );
  assert.match(suppliersUiSource, /normalizeSuppliersSettingsRecipientEmail\(entry\.email\)/);
  assert.doesNotMatch(suppliersUiSource, /normalizeInventoryCountSubtitleRestaurantName/);
  assert.match(
    gmailUiSource,
    /normalizeGmailSenderEmail\(visibleConnection\?\.sender_email\)\s*\|\|\s*\n?\s*t\("settings\.gmail\.status\.notConnected"\)/
  );
  assert.doesNotMatch(gmailUiSource, /normalizeInventoryCountSubtitleRestaurantName/);
  assert.match(dailyReportSource, /normalizeDailyReportSupplierName\(/);
  assert.match(dailyReportSource, /normalizeDailyReportSalesTopItemName\(/);
  assert.match(dailyReportSource, /normalizeDailyReportSignalLine\(/);
  assert.doesNotMatch(dailyReportSource, /normalizeInventoryCountSubtitleRestaurantName/);
  assert.doesNotMatch(countSource, /normalizeOrdersDetailTitleSupplierName/);
  assert.doesNotMatch(countSource, /presentationSupplierDraftLineIdentity/);
  assert.doesNotMatch(countSource, /orderPresentationLineIdentity/);

  const identityCode = identitySource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(identityCode, /presentationSupportSubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationPrivacySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationMemorySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationAutonomySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationActivitySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationInsightsSubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationSettingsProfileRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationTodayScreenTitleIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeGreetingRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationAskMiseRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationAutonomyRuleSupplierNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsCardTitleIdentity/);
  assert.doesNotMatch(identityCode, /presentationGmailSenderEmailIdentity/);
  assert.doesNotMatch(identityCode, /restaurantNameIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);
});

test("ASCII C prep keeps ordinary Inventory Count subtitle restaurant names stable", () => {
  assert.equal(asciiTrimInventoryCountSubtitleRestaurantName(`  ${restaurantName}  `), restaurantName);
  assert.equal(asciiTrimInventoryCountSubtitleRestaurantName(`\t${restaurantName}\n`), restaurantName);
  assert.equal(canonicalizeInventoryCountSubtitleRestaurantName(`  ${restaurantName}  `), restaurantName);
  assert.equal(normalizeInventoryCountSubtitleRestaurantName(`  ${restaurantName}  `), restaurantName);
  assert.equal(normalizeInventoryCountSubtitleRestaurantName("Harbor Cafe"), "Harbor Cafe");
  assert.equal(
    normalizeInventoryCountSubtitleRestaurantName(`Café ${restaurantName}`),
    `Café ${restaurantName}`
  );
});

test("Unicode-only space cannot bypass the localized Inventory Count subtitle fallback", () => {
  const unicodeOnly = `${em}${em}`;
  const nbspOnly = `${nbsp}`;
  const empty = "";
  // Simulate the prior always-interpolate-name row: a restaurant object with a
  // non-nullish empty / Unicode-only name still chose
  // inventory.count.subtitleRestaurant instead of the intentional localized
  // inventory.count.subtitle fallback.
  const priorDisplay = (value: string | null | undefined) =>
    value !== null && value !== undefined ? value : "FALLBACK";
  const priorChoseRestaurantSubtitle = (restaurantPresent: boolean, name: string) =>
    restaurantPresent && name !== null && name !== undefined;

  // Bypass proof: non-nullish Unicode-only space / empty string still select
  // the restaurant subtitle path and skip inventory.count.subtitle.
  assert.equal(priorDisplay(unicodeOnly), unicodeOnly);
  assert.equal(priorDisplay(nbspOnly), nbspOnly);
  assert.equal(priorDisplay(empty), empty);
  assert.equal(priorChoseRestaurantSubtitle(true, unicodeOnly), true);
  assert.equal(priorChoseRestaurantSubtitle(true, empty), true);
  assert.notEqual(priorDisplay(unicodeOnly), "FALLBACK");
  assert.notEqual(priorDisplay(empty), "FALLBACK");

  // Soft-null restores the intentional localized inventory.count.subtitle fallback.
  assert.equal(normalizeInventoryCountSubtitleRestaurantName(unicodeOnly), null);
  assert.equal(normalizeInventoryCountSubtitleRestaurantName(nbspOnly), null);
  assert.equal(normalizeInventoryCountSubtitleRestaurantName(unicodeOnly) || "FALLBACK", "FALLBACK");
  assert.equal(normalizeInventoryCountSubtitleRestaurantName("   ") || "FALLBACK", "FALLBACK");
  assert.equal(normalizeInventoryCountSubtitleRestaurantName(empty) || "FALLBACK", "FALLBACK");
});

test("Unicode em-space / NBSP padding cannot invent clean Inventory Count subtitle restaurant names", () => {
  const padded = `${em}${restaurantName}${em}`;
  const nbspName = `${nbsp}${restaurantName}${nbsp}`;
  const internalEm = `Luna${em}Bistro`;
  const internalNbsp = `Luna${nbsp}Bistro`;

  // Inventing proof: Unicode trim would invent the clean restaurant name.
  assert.equal(padded.trim(), restaurantName);
  assert.equal(nbspName.trim(), restaurantName);
  assert.equal(Boolean(padded), true);
  assert.equal(Boolean(nbspName), true);

  // ASCII C prep refuses that inventing equality.
  assert.equal(asciiTrimInventoryCountSubtitleRestaurantName(padded), padded);
  assert.equal(canonicalizeInventoryCountSubtitleRestaurantName(padded), null);
  assert.equal(canonicalizeInventoryCountSubtitleRestaurantName(nbspName), null);
  assert.equal(normalizeInventoryCountSubtitleRestaurantName(padded), null);
  assert.equal(normalizeInventoryCountSubtitleRestaurantName(nbspName), null);
  assert.equal(normalizeInventoryCountSubtitleRestaurantName(padded) || "FALLBACK", "FALLBACK");

  // Internal Unicode spaces are not stripped; they remain durable content.
  assert.equal(canonicalizeInventoryCountSubtitleRestaurantName(internalEm), internalEm);
  assert.equal(normalizeInventoryCountSubtitleRestaurantName(internalNbsp), internalNbsp);
  assert.equal(normalizeInventoryCountSubtitleRestaurantName(internalEm), internalEm);
});

test("soft empty, controls, and non-strings fail closed for Inventory Count subtitle restaurant names", () => {
  assert.equal(normalizeInventoryCountSubtitleRestaurantName(undefined), null);
  assert.equal(normalizeInventoryCountSubtitleRestaurantName(null), null);
  assert.equal(normalizeInventoryCountSubtitleRestaurantName(""), null);
  assert.equal(normalizeInventoryCountSubtitleRestaurantName("   "), null);
  assert.equal(normalizeInventoryCountSubtitleRestaurantName(123 as unknown as string), null);
  assert.equal(normalizeInventoryCountSubtitleRestaurantName(`\u0001${restaurantName}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizeInventoryCountSubtitleRestaurantName(`${restaurantName}\t`), restaurantName);
  assert.equal(normalizeInventoryCountSubtitleRestaurantName(`${restaurantName}\u0007`), null);
  assert.equal(normalizeInventoryCountSubtitleRestaurantName(em), null);
});
