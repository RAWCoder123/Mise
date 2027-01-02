import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiTrimMemorySubtitleRestaurantName,
  canonicalizeMemorySubtitleRestaurantName,
  normalizeMemorySubtitleRestaurantName
} from "../services/domain/presentationMemorySubtitleRestaurantNameIdentity";

const identitySource = readFileSync(
  new URL("../services/domain/presentationMemorySubtitleRestaurantNameIdentity.ts", import.meta.url),
  "utf8"
);
const memorySource = readFileSync(new URL("../app/more/restaurant-memory.tsx", import.meta.url), "utf8");
const autonomySource = readFileSync(new URL("../app/settings/autonomy.tsx", import.meta.url), "utf8");
const activitySource = readFileSync(new URL("../app/more/activity.tsx", import.meta.url), "utf8");
const supportSource = readFileSync(new URL("../app/settings/support.tsx", import.meta.url), "utf8");
const privacySource = readFileSync(new URL("../app/settings/privacy.tsx", import.meta.url), "utf8");
const countSource = readFileSync(new URL("../app/inventory/count.tsx", import.meta.url), "utf8");
const insightsSource = readFileSync(new URL("../app/(tabs)/insights.tsx", import.meta.url), "utf8");
const settingsSource = readFileSync(new URL("../app/(tabs)/settings.tsx", import.meta.url), "utf8");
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

test("MISE-005WH pins Restaurant Memory subtitle restaurant.name to ASCII C", () => {
  assert.match(identitySource, /MISE-005WH/);
  assert.match(memorySource, /MISE-005WH/);

  assert.match(
    identitySource,
    /export function asciiTrimMemorySubtitleRestaurantName\(value: string\) \{\s*return value\.replace\(\/\^\[ \\t\\n\\r\\f\\v\]\+/
  );
  assert.ok(identitySource.includes("/[\\u0000-\\u001f\\u007f]/"));
  // Single-line restaurant-name tips preserve NBSP — do not fold into plain space.
  assert.ok(!identitySource.includes('.replace(/\\u00a0/g, " ")'));
  const trimFn = identitySource.slice(
    identitySource.indexOf("export function asciiTrimMemorySubtitleRestaurantName("),
    identitySource.indexOf("function hasControlCharacters(")
  );
  assert.doesNotMatch(trimFn, /\.trim\(\)/);
  assert.doesNotMatch(trimFn, /\\s/);
  assert.doesNotMatch(trimFn, /\.toLowerCase\(\)/);

  assert.match(
    memorySource,
    /from "\.\.\/\.\.\/services\/domain\/presentationMemorySubtitleRestaurantNameIdentity"/
  );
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

  // Soft-seq tip invent leave-alone adaptation: tip already owns Autonomy
  // subtitle restaurant.name ASCII C (#1996 / soft-seq of #1043). Preserve that
  // tip path rather than requiring the older alone-OK raw
  // `restaurant ? t("autonomy.subtitle", { restaurant: restaurant.name })` gate
  // from draft #1042.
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
  assert.doesNotMatch(autonomySource, /normalizeMemorySubtitleRestaurantName/);

  // Soft-seq tip invent leave-alone adaptation: tip now owns Activity History
  // subtitle restaurant.name ASCII C (MISE-005WG / soft-seq of #1041). Preserve
  // that tip path rather than requiring the older alone-OK raw
  // `restaurant ? t("activity.subtitle", { restaurant: restaurant.name })` gate.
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
  assert.doesNotMatch(memorySource, /normalizeActivitySubtitleRestaurantName/);

  // Soft-seq tip invent leave-alone adaptation: tip now owns Support Settings
  // subtitle restaurant.name ASCII C (MISE-005WE / soft-seq of #1039). Preserve
  // that tip path rather than requiring the older alone-OK raw
  // `signedIn && restaurant ? t("support.subtitleRestaurant", { restaurant: restaurant.name })` gate.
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
  assert.doesNotMatch(memorySource, /normalizeSupportSubtitleRestaurantName/);

  // Soft-seq tip invent leave-alone adaptation: tip now owns Privacy Settings
  // subtitle restaurant.name ASCII C (MISE-005WD / soft-seq of #1036). Preserve
  // that tip path rather than requiring the older alone-OK raw
  // `signedIn && restaurant ? t("privacy.subtitleRestaurant", { restaurant: restaurant.name })` gate.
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
  assert.doesNotMatch(memorySource, /normalizePrivacySubtitleRestaurantName/);

  // Soft-seq tip invent leave-alone adaptation: tip now owns Inventory Count
  // subtitle restaurant.name ASCII C (MISE-005WF / soft-seq of #1040). Preserve
  // that tip path rather than requiring the older alone-OK raw
  // `t("inventory.count.subtitleRestaurant", { restaurant: restaurant.name })` gate.
  assert.match(countSource, /normalizeInventoryCountSubtitleRestaurantName\(/);
  assert.match(
    countSource,
    /inventoryCountSubtitleRestaurantName\s*\?\s*t\("inventory\.count\.subtitleRestaurant"/
  );
  assert.match(countSource, /restaurant: inventoryCountSubtitleRestaurantName/);
  assert.doesNotMatch(
    countSource,
    /t\("inventory\.count\.subtitleRestaurant", \{\s*restaurant: restaurant\.name/
  );
  assert.doesNotMatch(countSource, /normalizeMemorySubtitleRestaurantName/);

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
  assert.doesNotMatch(insightsSource, /normalizeMemorySubtitleRestaurantName/);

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
  // raw pass-throughs from draft #1042. Leave contested supplier draft line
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
  assert.doesNotMatch(homeSource, /normalizeMemorySubtitleRestaurantName/);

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
  assert.doesNotMatch(suppliersUiSource, /normalizeMemorySubtitleRestaurantName/);
  assert.match(
    gmailUiSource,
    /normalizeGmailSenderEmail\(visibleConnection\?\.sender_email\)\s*\|\|\s*\n?\s*t\("settings\.gmail\.status\.notConnected"\)/
  );
  assert.doesNotMatch(gmailUiSource, /normalizeMemorySubtitleRestaurantName/);
  assert.match(dailyReportSource, /normalizeDailyReportSupplierName\(/);
  assert.match(dailyReportSource, /normalizeDailyReportSalesTopItemName\(/);
  assert.match(dailyReportSource, /normalizeDailyReportSignalLine\(/);
  assert.doesNotMatch(dailyReportSource, /normalizeMemorySubtitleRestaurantName/);
  assert.doesNotMatch(memorySource, /normalizeOrdersDetailTitleSupplierName/);
  assert.doesNotMatch(memorySource, /presentationSupplierDraftLineIdentity/);
  assert.doesNotMatch(memorySource, /orderPresentationLineIdentity/);

  const identityCode = identitySource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(identityCode, /presentationAutonomySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationActivitySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationSupportSubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationPrivacySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationInsightsSubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationInventoryCountSubtitleRestaurantNameIdentity/);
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

test("ASCII C prep keeps ordinary Restaurant Memory subtitle restaurant names stable", () => {
  assert.equal(asciiTrimMemorySubtitleRestaurantName(`  ${restaurantName}  `), restaurantName);
  assert.equal(asciiTrimMemorySubtitleRestaurantName(`\t${restaurantName}\n`), restaurantName);
  assert.equal(canonicalizeMemorySubtitleRestaurantName(`  ${restaurantName}  `), restaurantName);
  assert.equal(normalizeMemorySubtitleRestaurantName(`  ${restaurantName}  `), restaurantName);
  assert.equal(normalizeMemorySubtitleRestaurantName("Harbor Cafe"), "Harbor Cafe");
  assert.equal(
    normalizeMemorySubtitleRestaurantName(`Café ${restaurantName}`),
    `Café ${restaurantName}`
  );
});

test("Unicode-only space cannot bypass the localized Memory subtitle.none fallback", () => {
  const unicodeOnly = `${em}${em}`;
  const nbspOnly = `${nbsp}`;
  const empty = "";
  // Simulate the prior always-interpolate-name row: a restaurant object with a
  // non-nullish empty / Unicode-only name still chose memory.subtitle instead
  // of the intentional localized memory.subtitle.none fallback.
  const priorDisplay = (value: string | null | undefined) =>
    value !== null && value !== undefined ? value : "FALLBACK";
  const priorChoseRestaurantSubtitle = (restaurantPresent: boolean, name: string) =>
    restaurantPresent && name !== null && name !== undefined;

  // Bypass proof: non-nullish Unicode-only space / empty string still select
  // the restaurant subtitle path and skip memory.subtitle.none.
  assert.equal(priorDisplay(unicodeOnly), unicodeOnly);
  assert.equal(priorDisplay(nbspOnly), nbspOnly);
  assert.equal(priorDisplay(empty), empty);
  assert.equal(priorChoseRestaurantSubtitle(true, unicodeOnly), true);
  assert.equal(priorChoseRestaurantSubtitle(true, empty), true);
  assert.notEqual(priorDisplay(unicodeOnly), "FALLBACK");
  assert.notEqual(priorDisplay(empty), "FALLBACK");

  // Soft-null restores the intentional localized memory.subtitle.none fallback.
  assert.equal(normalizeMemorySubtitleRestaurantName(unicodeOnly), null);
  assert.equal(normalizeMemorySubtitleRestaurantName(nbspOnly), null);
  assert.equal(normalizeMemorySubtitleRestaurantName(unicodeOnly) || "FALLBACK", "FALLBACK");
  assert.equal(normalizeMemorySubtitleRestaurantName("   ") || "FALLBACK", "FALLBACK");
  assert.equal(normalizeMemorySubtitleRestaurantName(empty) || "FALLBACK", "FALLBACK");
});

test("Unicode em-space / NBSP padding cannot invent clean Memory subtitle restaurant names", () => {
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
  assert.equal(asciiTrimMemorySubtitleRestaurantName(padded), padded);
  assert.equal(canonicalizeMemorySubtitleRestaurantName(padded), null);
  assert.equal(canonicalizeMemorySubtitleRestaurantName(nbspName), null);
  assert.equal(normalizeMemorySubtitleRestaurantName(padded), null);
  assert.equal(normalizeMemorySubtitleRestaurantName(nbspName), null);
  assert.equal(normalizeMemorySubtitleRestaurantName(padded) || "FALLBACK", "FALLBACK");

  // Internal Unicode spaces are not stripped; they remain durable content.
  assert.equal(canonicalizeMemorySubtitleRestaurantName(internalEm), internalEm);
  assert.equal(normalizeMemorySubtitleRestaurantName(internalNbsp), internalNbsp);
  assert.equal(normalizeMemorySubtitleRestaurantName(internalEm), internalEm);
});

test("soft empty, controls, and non-strings fail closed for Memory subtitle restaurant names", () => {
  assert.equal(normalizeMemorySubtitleRestaurantName(undefined), null);
  assert.equal(normalizeMemorySubtitleRestaurantName(null), null);
  assert.equal(normalizeMemorySubtitleRestaurantName(""), null);
  assert.equal(normalizeMemorySubtitleRestaurantName("   "), null);
  assert.equal(normalizeMemorySubtitleRestaurantName(123 as unknown as string), null);
  assert.equal(normalizeMemorySubtitleRestaurantName(`\u0001${restaurantName}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizeMemorySubtitleRestaurantName(`${restaurantName}\t`), restaurantName);
  assert.equal(normalizeMemorySubtitleRestaurantName(`${restaurantName}\u0007`), null);
  assert.equal(normalizeMemorySubtitleRestaurantName(em), null);
});
