import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiTrimInsightsSubtitleRestaurantName,
  canonicalizeInsightsSubtitleRestaurantName,
  normalizeInsightsSubtitleRestaurantName
} from "../services/domain/presentationInsightsSubtitleRestaurantNameIdentity";

const identitySource = readFileSync(
  new URL("../services/domain/presentationInsightsSubtitleRestaurantNameIdentity.ts", import.meta.url),
  "utf8"
);
const insightsSource = readFileSync(new URL("../app/(tabs)/insights.tsx", import.meta.url), "utf8");
const countSource = readFileSync(new URL("../app/inventory/count.tsx", import.meta.url), "utf8");
const supportSource = readFileSync(new URL("../app/settings/support.tsx", import.meta.url), "utf8");
const privacySource = readFileSync(new URL("../app/settings/privacy.tsx", import.meta.url), "utf8");
const settingsSource = readFileSync(new URL("../app/(tabs)/settings.tsx", import.meta.url), "utf8");
const salesImportSource = readFileSync(
  new URL("../app/settings/sales-import.tsx", import.meta.url),
  "utf8"
);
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

test("MISE-005WC pins Insights subtitle restaurant.name to ASCII C", () => {
  assert.match(identitySource, /MISE-005WC/);
  assert.match(insightsSource, /MISE-005WC/);

  assert.match(
    identitySource,
    /export function asciiTrimInsightsSubtitleRestaurantName\(value: string\) \{\s*return value\.replace\(\/\^\[ \\t\\n\\r\\f\\v\]\+/
  );
  assert.ok(identitySource.includes("/[\\u0000-\\u001f\\u007f]/"));
  // Single-line restaurant-name tips preserve NBSP — do not fold into plain space.
  assert.ok(!identitySource.includes('.replace(/\\u00a0/g, " ")'));
  const trimFn = identitySource.slice(
    identitySource.indexOf("export function asciiTrimInsightsSubtitleRestaurantName("),
    identitySource.indexOf("function hasControlCharacters(")
  );
  assert.doesNotMatch(trimFn, /\.trim\(\)/);
  assert.doesNotMatch(trimFn, /\\s/);
  assert.doesNotMatch(trimFn, /\.toLowerCase\(\)/);

  assert.match(
    insightsSource,
    /from "\.\.\/\.\.\/services\/domain\/presentationInsightsSubtitleRestaurantNameIdentity"/
  );
  assert.match(insightsSource, /normalizeInsightsSubtitleRestaurantName\(/);
  assert.match(
    insightsSource,
    /restaurant && insightsSubtitleRestaurantName\s*\?\s*t\("insights\.subtitleRestaurantStyle"/
  );
  assert.match(insightsSource, /restaurant: insightsSubtitleRestaurantName/);
  assert.match(insightsSource, /: t\("insights\.subtitle"\)/);
  assert.doesNotMatch(
    insightsSource,
    /restaurant\s*\?\s*t\("insights\.subtitleRestaurantStyle", \{\s*restaurant: restaurant\.name/
  );

  // Leave Insights profile restaurant-name chip on open #969 (still Unicode-trim on tip).
  assert.match(
    insightsSource,
    /restaurantName\?\.trim\(\) \|\| t\("insights\.analytics\.profile\.unknown"\)/
  );

  // Soft-seq tip invent leave-alone adaptation: tip now owns Insights hub
  // subtitle cuisine_type ASCII C (#2004 / soft-seq of #1029).
  // Preserve that tip path rather than requiring the older alone-OK raw
  // `serviceLabel ?? restaurant.cuisine_type ?? t("settings.profile.cuisineFallback")` gate.
  assert.match(insightsSource, /normalizeInsightsSubtitleCuisine\(/);
  assert.match(
    insightsSource,
    /serviceLabel \?\?\s*normalizeInsightsSubtitleCuisine\(restaurant\.cuisine_type\) \?\?\s*t\("settings\.profile\.cuisineFallback"\)/
  );
  assert.doesNotMatch(
    insightsSource,
    /serviceLabel \?\? restaurant\.cuisine_type \?\? t\("settings\.profile\.cuisineFallback"\)/
  );

  // Soft-seq tip invent leave-alone adaptation: tip already owns Support
  // Settings subtitle restaurant.name ASCII C (#2000 / soft-seq of #1039).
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
  assert.doesNotMatch(supportSource, /normalizeInsightsSubtitleRestaurantName/);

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
  assert.doesNotMatch(privacySource, /normalizeInsightsSubtitleRestaurantName/);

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
  assert.doesNotMatch(memorySource, /normalizeInsightsSubtitleRestaurantName/);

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
  assert.doesNotMatch(autonomySource, /normalizeInsightsSubtitleRestaurantName/);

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
  assert.doesNotMatch(activitySource, /normalizeInsightsSubtitleRestaurantName/);

  // Soft-seq tip invent leave-alone adaptation: tip already owns Inventory
  // Count subtitle restaurant.name ASCII C (#2002 / soft-seq of #1040).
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
  assert.doesNotMatch(countSource, /normalizeInsightsSubtitleRestaurantName/);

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

  // Leave Sales Import hero restaurant-name tip path on open #1022 (still ?? on tip).
  assert.match(
    salesImportSource,
    /restaurant\?\.name \?\? t\("common\.notSet"\)/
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
  // raw pass-throughs from draft #1037. Leave contested supplier draft line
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
  assert.doesNotMatch(homeSource, /normalizeInsightsSubtitleRestaurantName/);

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
  assert.doesNotMatch(suppliersUiSource, /normalizeInsightsSubtitleRestaurantName/);
  assert.match(
    gmailUiSource,
    /normalizeGmailSenderEmail\(visibleConnection\?\.sender_email\)\s*\|\|\s*\n?\s*t\("settings\.gmail\.status\.notConnected"\)/
  );
  assert.doesNotMatch(gmailUiSource, /normalizeInsightsSubtitleRestaurantName/);
  assert.match(dailyReportSource, /normalizeDailyReportSupplierName\(/);
  assert.match(dailyReportSource, /normalizeDailyReportSalesTopItemName\(/);
  assert.match(dailyReportSource, /normalizeDailyReportSignalLine\(/);
  assert.doesNotMatch(dailyReportSource, /normalizeInsightsSubtitleRestaurantName/);
  assert.doesNotMatch(insightsSource, /normalizeOrdersDetailTitleSupplierName/);
  assert.doesNotMatch(insightsSource, /presentationSupplierDraftLineIdentity/);
  assert.doesNotMatch(insightsSource, /orderPresentationLineIdentity/);

  const identityCode = identitySource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(identityCode, /presentationSupportSubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationPrivacySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationMemorySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationAutonomySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationActivitySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationInventoryCountSubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationInsightsSubtitleCuisineIdentity/);
  assert.doesNotMatch(identityCode, /presentationInsightsProfileRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationSettingsProfileRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationSalesImportRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationTodayScreenTitleIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeGreetingRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationAskMiseRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationAutonomyRuleSupplierNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsCardTitleIdentity/);
  assert.doesNotMatch(identityCode, /presentationGmailSenderEmailIdentity/);
  assert.doesNotMatch(identityCode, /restaurantNameIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);
});

test("ASCII C prep keeps ordinary Insights subtitle restaurant names stable", () => {
  assert.equal(asciiTrimInsightsSubtitleRestaurantName(`  ${restaurantName}  `), restaurantName);
  assert.equal(asciiTrimInsightsSubtitleRestaurantName(`\t${restaurantName}\n`), restaurantName);
  assert.equal(canonicalizeInsightsSubtitleRestaurantName(`  ${restaurantName}  `), restaurantName);
  assert.equal(normalizeInsightsSubtitleRestaurantName(`  ${restaurantName}  `), restaurantName);
  assert.equal(normalizeInsightsSubtitleRestaurantName("Harbor Cafe"), "Harbor Cafe");
  assert.equal(
    normalizeInsightsSubtitleRestaurantName(`Café ${restaurantName}`),
    `Café ${restaurantName}`
  );
});

test("Unicode-only space cannot bypass the localized Insights subtitle fallback", () => {
  const unicodeOnly = `${em}${em}`;
  const nbspOnly = `${nbsp}`;
  const empty = "";
  // Simulate the prior always-interpolate-name row: a restaurant object with a
  // non-nullish empty / Unicode-only name still chose subtitleRestaurantStyle
  // instead of the intentional localized insights.subtitle fallback.
  const priorDisplay = (value: string | null | undefined) =>
    value !== null && value !== undefined ? value : "FALLBACK";
  const priorChoseStyledSubtitle = (restaurantPresent: boolean, name: string) =>
    restaurantPresent && name !== null && name !== undefined;

  // Bypass proof: non-nullish Unicode-only space / empty string still select
  // the styled subtitle path and skip insights.subtitle.
  assert.equal(priorDisplay(unicodeOnly), unicodeOnly);
  assert.equal(priorDisplay(nbspOnly), nbspOnly);
  assert.equal(priorDisplay(empty), empty);
  assert.equal(priorChoseStyledSubtitle(true, unicodeOnly), true);
  assert.equal(priorChoseStyledSubtitle(true, empty), true);
  assert.notEqual(priorDisplay(unicodeOnly), "FALLBACK");
  assert.notEqual(priorDisplay(empty), "FALLBACK");

  // Soft-null restores the intentional localized insights.subtitle fallback.
  assert.equal(normalizeInsightsSubtitleRestaurantName(unicodeOnly), null);
  assert.equal(normalizeInsightsSubtitleRestaurantName(nbspOnly), null);
  assert.equal(normalizeInsightsSubtitleRestaurantName(unicodeOnly) || "FALLBACK", "FALLBACK");
  assert.equal(normalizeInsightsSubtitleRestaurantName("   ") || "FALLBACK", "FALLBACK");
  assert.equal(normalizeInsightsSubtitleRestaurantName(empty) || "FALLBACK", "FALLBACK");
});

test("Unicode em-space / NBSP padding cannot invent clean Insights subtitle restaurant names", () => {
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
  assert.equal(asciiTrimInsightsSubtitleRestaurantName(padded), padded);
  assert.equal(canonicalizeInsightsSubtitleRestaurantName(padded), null);
  assert.equal(canonicalizeInsightsSubtitleRestaurantName(nbspName), null);
  assert.equal(normalizeInsightsSubtitleRestaurantName(padded), null);
  assert.equal(normalizeInsightsSubtitleRestaurantName(nbspName), null);
  assert.equal(normalizeInsightsSubtitleRestaurantName(padded) || "FALLBACK", "FALLBACK");

  // Internal Unicode spaces are not stripped; they remain durable content.
  assert.equal(canonicalizeInsightsSubtitleRestaurantName(internalEm), internalEm);
  assert.equal(normalizeInsightsSubtitleRestaurantName(internalNbsp), internalNbsp);
  assert.equal(normalizeInsightsSubtitleRestaurantName(internalEm), internalEm);
});

test("soft empty, controls, and non-strings fail closed for Insights subtitle restaurant names", () => {
  assert.equal(normalizeInsightsSubtitleRestaurantName(undefined), null);
  assert.equal(normalizeInsightsSubtitleRestaurantName(null), null);
  assert.equal(normalizeInsightsSubtitleRestaurantName(""), null);
  assert.equal(normalizeInsightsSubtitleRestaurantName("   "), null);
  assert.equal(normalizeInsightsSubtitleRestaurantName(123 as unknown as string), null);
  assert.equal(normalizeInsightsSubtitleRestaurantName(`\u0001${restaurantName}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizeInsightsSubtitleRestaurantName(`${restaurantName}\t`), restaurantName);
  assert.equal(normalizeInsightsSubtitleRestaurantName(`${restaurantName}\u0007`), null);
  assert.equal(normalizeInsightsSubtitleRestaurantName(em), null);
});
