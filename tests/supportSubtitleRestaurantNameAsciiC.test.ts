import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiTrimSupportSubtitleRestaurantName,
  canonicalizeSupportSubtitleRestaurantName,
  normalizeSupportSubtitleRestaurantName
} from "../services/domain/presentationSupportSubtitleRestaurantNameIdentity";

const identitySource = readFileSync(
  new URL("../services/domain/presentationSupportSubtitleRestaurantNameIdentity.ts", import.meta.url),
  "utf8"
);
const supportSource = readFileSync(new URL("../app/settings/support.tsx", import.meta.url), "utf8");
const privacySource = readFileSync(new URL("../app/settings/privacy.tsx", import.meta.url), "utf8");
const countSource = readFileSync(new URL("../app/inventory/count.tsx", import.meta.url), "utf8");
const insightsSource = readFileSync(new URL("../app/(tabs)/insights.tsx", import.meta.url), "utf8");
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

test("MISE-005WE pins Support subtitle restaurant.name to ASCII C", () => {
  assert.match(identitySource, /MISE-005WE/);
  assert.match(supportSource, /MISE-005WE/);

  assert.match(
    identitySource,
    /export function asciiTrimSupportSubtitleRestaurantName\(value: string\) \{\s*return value\.replace\(\/\^\[ \\t\\n\\r\\f\\v\]\+/
  );
  assert.ok(identitySource.includes("/[\\u0000-\\u001f\\u007f]/"));
  // Single-line restaurant-name tips preserve NBSP — do not fold into plain space.
  assert.ok(!identitySource.includes('.replace(/\\u00a0/g, " ")'));
  const trimFn = identitySource.slice(
    identitySource.indexOf("export function asciiTrimSupportSubtitleRestaurantName("),
    identitySource.indexOf("function hasControlCharacters(")
  );
  assert.doesNotMatch(trimFn, /\.trim\(\)/);
  assert.doesNotMatch(trimFn, /\\s/);
  assert.doesNotMatch(trimFn, /\.toLowerCase\(\)/);

  assert.match(
    supportSource,
    /from "\.\.\/\.\.\/services\/domain\/presentationSupportSubtitleRestaurantNameIdentity"/
  );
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

  // Soft-seq tip invent leave-alone adaptation: tip already owns Restaurant
  // Memory subtitle restaurant.name ASCII C (#1998 / soft-seq of #1042).
  // Preserve that tip path rather than requiring the older alone-OK raw
  // `restaurant ? t("memory.subtitle", { restaurant: restaurant.name })` gate
  // from draft #1039.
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
  assert.doesNotMatch(memorySource, /normalizeSupportSubtitleRestaurantName/);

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
  assert.doesNotMatch(autonomySource, /normalizeSupportSubtitleRestaurantName/);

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
  assert.doesNotMatch(activitySource, /normalizeSupportSubtitleRestaurantName/);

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
  assert.doesNotMatch(supportSource, /normalizePrivacySubtitleRestaurantName/);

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
  assert.doesNotMatch(countSource, /normalizeSupportSubtitleRestaurantName/);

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
  assert.doesNotMatch(insightsSource, /normalizeSupportSubtitleRestaurantName/);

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
  // raw pass-throughs from draft #1039. Leave contested supplier draft line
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
  assert.doesNotMatch(homeSource, /normalizeSupportSubtitleRestaurantName/);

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
  assert.doesNotMatch(suppliersUiSource, /normalizeSupportSubtitleRestaurantName/);
  assert.match(
    gmailUiSource,
    /normalizeGmailSenderEmail\(visibleConnection\?\.sender_email\)\s*\|\|\s*\n?\s*t\("settings\.gmail\.status\.notConnected"\)/
  );
  assert.doesNotMatch(gmailUiSource, /normalizeSupportSubtitleRestaurantName/);
  assert.match(dailyReportSource, /normalizeDailyReportSupplierName\(/);
  assert.match(dailyReportSource, /normalizeDailyReportSalesTopItemName\(/);
  assert.match(dailyReportSource, /normalizeDailyReportSignalLine\(/);
  assert.doesNotMatch(dailyReportSource, /normalizeSupportSubtitleRestaurantName/);
  assert.doesNotMatch(supportSource, /normalizeOrdersDetailTitleSupplierName/);
  assert.doesNotMatch(supportSource, /presentationSupplierDraftLineIdentity/);
  assert.doesNotMatch(supportSource, /orderPresentationLineIdentity/);

  const identityCode = identitySource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(identityCode, /presentationMemorySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationAutonomySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationActivitySubtitleRestaurantNameIdentity/);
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

test("ASCII C prep keeps ordinary Support subtitle restaurant names stable", () => {
  assert.equal(asciiTrimSupportSubtitleRestaurantName(`  ${restaurantName}  `), restaurantName);
  assert.equal(asciiTrimSupportSubtitleRestaurantName(`\t${restaurantName}\n`), restaurantName);
  assert.equal(canonicalizeSupportSubtitleRestaurantName(`  ${restaurantName}  `), restaurantName);
  assert.equal(normalizeSupportSubtitleRestaurantName(`  ${restaurantName}  `), restaurantName);
  assert.equal(normalizeSupportSubtitleRestaurantName("Harbor Cafe"), "Harbor Cafe");
  assert.equal(
    normalizeSupportSubtitleRestaurantName(`Café ${restaurantName}`),
    `Café ${restaurantName}`
  );
});

test("Unicode-only space cannot bypass the localized Support subtitle fallback", () => {
  const unicodeOnly = `${em}${em}`;
  const nbspOnly = `${nbsp}`;
  const empty = "";
  // Simulate the prior always-interpolate-name row: a signed-in restaurant
  // object with a non-nullish empty / Unicode-only name still chose
  // support.subtitleRestaurant instead of the intentional localized
  // support.subtitle fallback.
  const priorDisplay = (value: string | null | undefined) =>
    value !== null && value !== undefined ? value : "FALLBACK";
  const priorChoseRestaurantSubtitle = (signedIn: boolean, restaurantPresent: boolean, name: string) =>
    signedIn && restaurantPresent && name !== null && name !== undefined;

  // Bypass proof: non-nullish Unicode-only space / empty string still select
  // the restaurant subtitle path and skip support.subtitle.
  assert.equal(priorDisplay(unicodeOnly), unicodeOnly);
  assert.equal(priorDisplay(nbspOnly), nbspOnly);
  assert.equal(priorDisplay(empty), empty);
  assert.equal(priorChoseRestaurantSubtitle(true, true, unicodeOnly), true);
  assert.equal(priorChoseRestaurantSubtitle(true, true, empty), true);
  assert.notEqual(priorDisplay(unicodeOnly), "FALLBACK");
  assert.notEqual(priorDisplay(empty), "FALLBACK");

  // Soft-null restores the intentional localized support.subtitle fallback.
  assert.equal(normalizeSupportSubtitleRestaurantName(unicodeOnly), null);
  assert.equal(normalizeSupportSubtitleRestaurantName(nbspOnly), null);
  assert.equal(normalizeSupportSubtitleRestaurantName(unicodeOnly) || "FALLBACK", "FALLBACK");
  assert.equal(normalizeSupportSubtitleRestaurantName("   ") || "FALLBACK", "FALLBACK");
  assert.equal(normalizeSupportSubtitleRestaurantName(empty) || "FALLBACK", "FALLBACK");
});

test("Unicode em-space / NBSP padding cannot invent clean Support subtitle restaurant names", () => {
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
  assert.equal(asciiTrimSupportSubtitleRestaurantName(padded), padded);
  assert.equal(canonicalizeSupportSubtitleRestaurantName(padded), null);
  assert.equal(canonicalizeSupportSubtitleRestaurantName(nbspName), null);
  assert.equal(normalizeSupportSubtitleRestaurantName(padded), null);
  assert.equal(normalizeSupportSubtitleRestaurantName(nbspName), null);
  assert.equal(normalizeSupportSubtitleRestaurantName(padded) || "FALLBACK", "FALLBACK");

  // Internal Unicode spaces are not stripped; they remain durable content.
  assert.equal(canonicalizeSupportSubtitleRestaurantName(internalEm), internalEm);
  assert.equal(normalizeSupportSubtitleRestaurantName(internalNbsp), internalNbsp);
  assert.equal(normalizeSupportSubtitleRestaurantName(internalEm), internalEm);
});

test("soft empty, controls, and non-strings fail closed for Support subtitle restaurant names", () => {
  assert.equal(normalizeSupportSubtitleRestaurantName(undefined), null);
  assert.equal(normalizeSupportSubtitleRestaurantName(null), null);
  assert.equal(normalizeSupportSubtitleRestaurantName(""), null);
  assert.equal(normalizeSupportSubtitleRestaurantName("   "), null);
  assert.equal(normalizeSupportSubtitleRestaurantName(123 as unknown as string), null);
  assert.equal(normalizeSupportSubtitleRestaurantName(`\u0001${restaurantName}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizeSupportSubtitleRestaurantName(`${restaurantName}\t`), restaurantName);
  assert.equal(normalizeSupportSubtitleRestaurantName(`${restaurantName}\u0007`), null);
  assert.equal(normalizeSupportSubtitleRestaurantName(em), null);
});
