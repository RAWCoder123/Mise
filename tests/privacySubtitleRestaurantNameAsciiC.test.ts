import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiTrimPrivacySubtitleRestaurantName,
  canonicalizePrivacySubtitleRestaurantName,
  normalizePrivacySubtitleRestaurantName
} from "../services/domain/presentationPrivacySubtitleRestaurantNameIdentity";

const identitySource = readFileSync(
  new URL("../services/domain/presentationPrivacySubtitleRestaurantNameIdentity.ts", import.meta.url),
  "utf8"
);
const privacySource = readFileSync(new URL("../app/settings/privacy.tsx", import.meta.url), "utf8");
const supportSource = readFileSync(new URL("../app/settings/support.tsx", import.meta.url), "utf8");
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

test("MISE-005WD pins Privacy subtitle restaurant.name to ASCII C", () => {
  assert.match(identitySource, /MISE-005WD/);
  assert.match(privacySource, /MISE-005WD/);

  assert.match(
    identitySource,
    /export function asciiTrimPrivacySubtitleRestaurantName\(value: string\) \{\s*return value\.replace\(\/\^\[ \\t\\n\\r\\f\\v\]\+/
  );
  assert.ok(identitySource.includes("/[\\u0000-\\u001f\\u007f]/"));
  // Single-line restaurant-name tips preserve NBSP — do not fold into plain space.
  assert.ok(!identitySource.includes('.replace(/\\u00a0/g, " ")'));
  const trimFn = identitySource.slice(
    identitySource.indexOf("export function asciiTrimPrivacySubtitleRestaurantName("),
    identitySource.indexOf("function hasControlCharacters(")
  );
  assert.doesNotMatch(trimFn, /\.trim\(\)/);
  assert.doesNotMatch(trimFn, /\\s/);
  assert.doesNotMatch(trimFn, /\.toLowerCase\(\)/);

  assert.match(
    privacySource,
    /from "\.\.\/\.\.\/services\/domain\/presentationPrivacySubtitleRestaurantNameIdentity"/
  );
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

  // Soft-seq tip invent leave-alone adaptation: tip already owns Support
  // Settings subtitle restaurant.name ASCII C (#2000 / soft-seq of #1039).
  // Preserve that tip path rather than requiring the older alone-OK raw
  // `signedIn && restaurant ? t("support.subtitleRestaurant", { restaurant: restaurant.name })` gate
  // from draft #1036.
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
  assert.doesNotMatch(supportSource, /normalizePrivacySubtitleRestaurantName/);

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
  assert.doesNotMatch(memorySource, /normalizePrivacySubtitleRestaurantName/);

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
  assert.doesNotMatch(autonomySource, /normalizePrivacySubtitleRestaurantName/);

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
  assert.doesNotMatch(activitySource, /normalizePrivacySubtitleRestaurantName/);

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
  assert.doesNotMatch(countSource, /normalizePrivacySubtitleRestaurantName/);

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
  assert.doesNotMatch(insightsSource, /normalizePrivacySubtitleRestaurantName/);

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
  // raw pass-throughs from draft #1036. Leave contested supplier draft line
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
  assert.doesNotMatch(homeSource, /normalizePrivacySubtitleRestaurantName/);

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
  assert.doesNotMatch(suppliersUiSource, /normalizePrivacySubtitleRestaurantName/);
  assert.match(
    gmailUiSource,
    /normalizeGmailSenderEmail\(visibleConnection\?\.sender_email\)\s*\|\|\s*\n?\s*t\("settings\.gmail\.status\.notConnected"\)/
  );
  assert.doesNotMatch(gmailUiSource, /normalizePrivacySubtitleRestaurantName/);
  assert.match(dailyReportSource, /normalizeDailyReportSupplierName\(/);
  assert.match(dailyReportSource, /normalizeDailyReportSalesTopItemName\(/);
  assert.match(dailyReportSource, /normalizeDailyReportSignalLine\(/);
  assert.doesNotMatch(dailyReportSource, /normalizePrivacySubtitleRestaurantName/);
  assert.doesNotMatch(privacySource, /normalizeOrdersDetailTitleSupplierName/);
  assert.doesNotMatch(privacySource, /presentationSupplierDraftLineIdentity/);
  assert.doesNotMatch(privacySource, /orderPresentationLineIdentity/);

  const identityCode = identitySource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(identityCode, /presentationSupportSubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationMemorySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationAutonomySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationActivitySubtitleRestaurantNameIdentity/);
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

test("ASCII C prep keeps ordinary Privacy subtitle restaurant names stable", () => {
  assert.equal(asciiTrimPrivacySubtitleRestaurantName(`  ${restaurantName}  `), restaurantName);
  assert.equal(asciiTrimPrivacySubtitleRestaurantName(`\t${restaurantName}\n`), restaurantName);
  assert.equal(canonicalizePrivacySubtitleRestaurantName(`  ${restaurantName}  `), restaurantName);
  assert.equal(normalizePrivacySubtitleRestaurantName(`  ${restaurantName}  `), restaurantName);
  assert.equal(normalizePrivacySubtitleRestaurantName("Harbor Cafe"), "Harbor Cafe");
  assert.equal(
    normalizePrivacySubtitleRestaurantName(`Café ${restaurantName}`),
    `Café ${restaurantName}`
  );
});

test("Unicode-only space cannot bypass the localized Privacy subtitle fallback", () => {
  const unicodeOnly = `${em}${em}`;
  const nbspOnly = `${nbsp}`;
  const empty = "";
  // Simulate the prior always-interpolate-name row: a signed-in restaurant
  // object with a non-nullish empty / Unicode-only name still chose
  // privacy.subtitleRestaurant instead of the intentional localized
  // privacy.subtitle fallback.
  const priorDisplay = (value: string | null | undefined) =>
    value !== null && value !== undefined ? value : "FALLBACK";
  const priorChoseRestaurantSubtitle = (signedIn: boolean, restaurantPresent: boolean, name: string) =>
    signedIn && restaurantPresent && name !== null && name !== undefined;

  // Bypass proof: non-nullish Unicode-only space / empty string still select
  // the restaurant subtitle path and skip privacy.subtitle.
  assert.equal(priorDisplay(unicodeOnly), unicodeOnly);
  assert.equal(priorDisplay(nbspOnly), nbspOnly);
  assert.equal(priorDisplay(empty), empty);
  assert.equal(priorChoseRestaurantSubtitle(true, true, unicodeOnly), true);
  assert.equal(priorChoseRestaurantSubtitle(true, true, empty), true);
  assert.notEqual(priorDisplay(unicodeOnly), "FALLBACK");
  assert.notEqual(priorDisplay(empty), "FALLBACK");

  // Soft-null restores the intentional localized privacy.subtitle fallback.
  assert.equal(normalizePrivacySubtitleRestaurantName(unicodeOnly), null);
  assert.equal(normalizePrivacySubtitleRestaurantName(nbspOnly), null);
  assert.equal(normalizePrivacySubtitleRestaurantName(unicodeOnly) || "FALLBACK", "FALLBACK");
  assert.equal(normalizePrivacySubtitleRestaurantName("   ") || "FALLBACK", "FALLBACK");
  assert.equal(normalizePrivacySubtitleRestaurantName(empty) || "FALLBACK", "FALLBACK");
});

test("Unicode em-space / NBSP padding cannot invent clean Privacy subtitle restaurant names", () => {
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
  assert.equal(asciiTrimPrivacySubtitleRestaurantName(padded), padded);
  assert.equal(canonicalizePrivacySubtitleRestaurantName(padded), null);
  assert.equal(canonicalizePrivacySubtitleRestaurantName(nbspName), null);
  assert.equal(normalizePrivacySubtitleRestaurantName(padded), null);
  assert.equal(normalizePrivacySubtitleRestaurantName(nbspName), null);
  assert.equal(normalizePrivacySubtitleRestaurantName(padded) || "FALLBACK", "FALLBACK");

  // Internal Unicode spaces are not stripped; they remain durable content.
  assert.equal(canonicalizePrivacySubtitleRestaurantName(internalEm), internalEm);
  assert.equal(normalizePrivacySubtitleRestaurantName(internalNbsp), internalNbsp);
  assert.equal(normalizePrivacySubtitleRestaurantName(internalEm), internalEm);
});

test("soft empty, controls, and non-strings fail closed for Privacy subtitle restaurant names", () => {
  assert.equal(normalizePrivacySubtitleRestaurantName(undefined), null);
  assert.equal(normalizePrivacySubtitleRestaurantName(null), null);
  assert.equal(normalizePrivacySubtitleRestaurantName(""), null);
  assert.equal(normalizePrivacySubtitleRestaurantName("   "), null);
  assert.equal(normalizePrivacySubtitleRestaurantName(123 as unknown as string), null);
  assert.equal(normalizePrivacySubtitleRestaurantName(`\u0001${restaurantName}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizePrivacySubtitleRestaurantName(`${restaurantName}\t`), restaurantName);
  assert.equal(normalizePrivacySubtitleRestaurantName(`${restaurantName}\u0007`), null);
  assert.equal(normalizePrivacySubtitleRestaurantName(em), null);
});
