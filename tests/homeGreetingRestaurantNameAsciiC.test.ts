import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiTrimHomeGreetingRestaurantName,
  canonicalizeHomeGreetingRestaurantName,
  normalizeHomeGreetingRestaurantName
} from "../services/domain/presentationHomeGreetingRestaurantNameIdentity";

const identitySource = readFileSync(
  new URL("../services/domain/presentationHomeGreetingRestaurantNameIdentity.ts", import.meta.url),
  "utf8"
);
const homeSource = readFileSync(new URL("../app/(tabs)/home.tsx", import.meta.url), "utf8");
const catalogSource = readFileSync(new URL("../i18n/catalog.ts", import.meta.url), "utf8");
const autonomySource = readFileSync(new URL("../app/settings/autonomy.tsx", import.meta.url), "utf8");
const memorySource = readFileSync(new URL("../app/more/restaurant-memory.tsx", import.meta.url), "utf8");
const activitySource = readFileSync(new URL("../app/more/activity.tsx", import.meta.url), "utf8");
const supportSource = readFileSync(new URL("../app/settings/support.tsx", import.meta.url), "utf8");
const privacySource = readFileSync(new URL("../app/settings/privacy.tsx", import.meta.url), "utf8");
const countSource = readFileSync(new URL("../app/inventory/count.tsx", import.meta.url), "utf8");
const insightsSource = readFileSync(new URL("../app/(tabs)/insights.tsx", import.meta.url), "utf8");
const settingsSource = readFileSync(new URL("../app/(tabs)/settings.tsx", import.meta.url), "utf8");
const askMiseSource = readFileSync(new URL("../app/ask-mise.tsx", import.meta.url), "utf8");
const teamSource = readFileSync(new URL("../app/settings/team.tsx", import.meta.url), "utf8");
const gmailUiSource = readFileSync(new URL("../app/settings/gmail.tsx", import.meta.url), "utf8");

const restaurantName = "Luna Bistro";
const em = "\u2003";
const nbsp = "\u00a0";

test("MISE-005WJ pins Home greeting restaurant.name to ASCII C", () => {
  assert.match(identitySource, /MISE-005WJ/);
  assert.match(homeSource, /MISE-005WJ/);

  assert.match(
    identitySource,
    /export function asciiTrimHomeGreetingRestaurantName\(value: string\) \{\s*return value\.replace\(\/\^\[ \\t\\n\\r\\f\\v\]\+/
  );

  assert.match(
    homeSource,
    /from "\.\.\/\.\.\/services\/domain\/presentationHomeGreetingRestaurantNameIdentity"/
  );
  assert.match(homeSource, /normalizeHomeGreetingRestaurantName\(/);
  assert.match(
    homeSource,
    /homeGreetingRestaurantName\s*\?\s*t\("home\.greeting\.subtext"/
  );
  assert.match(homeSource, /restaurant: homeGreetingRestaurantName/);
  assert.match(homeSource, /t\("home\.greeting\.subtext\.none"\)/);
  assert.doesNotMatch(
    homeSource,
    /t\("home\.greeting\.subtext", \{\s*restaurant: restaurant\.name/
  );

  assert.match(catalogSource, /"home\.greeting\.subtext\.none": "Here’s what’s happening today\."/);
  assert.match(catalogSource, /"home\.greeting\.subtext\.none": "Esto es lo que ocurre hoy\."/);
  assert.match(catalogSource, /"home\.greeting\.subtext\.none": "这是今日最新情况。"/);

  // Soft-seq tip adaptation: tip #1979 already owns StatusNotice topRisk /
  // summary / whyItMatters / approval titles, ApprovalsSection whyItMatters /
  // recommendedAction / card.title / approve-button a11y ASCII C, Home
  // POS/Gmail connection-failure StatusNotice titles, StatusNotice low-stock
  // itemName ASCII C, and pilot-readiness / purchase-authority recovery chrome.
  // Preserve those paths rather than requiring the older alone-OK Approvals
  // card.title raw pass-through from draft #1044.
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
  // Soft-seq tip invent leave-alone adaptation: tip now owns Settings/Gmail
  // sender_email ASCII C (MISE-005VK / soft-seq of #1019). Preserve that tip
  // path rather than requiring the older alone-OK raw
  // `visibleConnection?.sender_email ?? notConnected` gate. Home still owns
  // only the gmailSync StatusNotice title route into Settings/Gmail.
  assert.match(
    gmailUiSource,
    /normalizeGmailSenderEmail\(visibleConnection\?\.sender_email\)\s*\|\|\s*\n?\s*t\("settings\.gmail\.status\.notConnected"\)/
  );
  assert.doesNotMatch(
    gmailUiSource,
    /visibleConnection\?\.sender_email \?\? t\("settings\.gmail\.status\.notConnected"\)/
  );
  assert.doesNotMatch(homeSource, /normalizeGmailSenderEmail/);

  // Soft-seq tip invent leave-alone adaptation: tip now owns Autonomy subtitle
  // restaurant.name ASCII C (MISE-005WI / soft-seq of #1043). Preserve that tip
  // path rather than requiring the older alone-OK raw
  // `restaurant ? t("autonomy.subtitle", { restaurant: restaurant.name })` gate.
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

  // Soft-seq tip invent leave-alone adaptation: tip now owns Restaurant Memory
  // subtitle restaurant.name ASCII C (MISE-005WH / soft-seq of #1042). Preserve
  // that tip path rather than requiring the older alone-OK raw
  // `restaurant ? t("memory.subtitle", { restaurant: restaurant.name })` gate.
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
  assert.doesNotMatch(homeSource, /normalizeMemorySubtitleRestaurantName/);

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
  assert.doesNotMatch(homeSource, /normalizeActivitySubtitleRestaurantName/);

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
  assert.doesNotMatch(homeSource, /normalizeSupportSubtitleRestaurantName/);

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
  assert.doesNotMatch(homeSource, /normalizePrivacySubtitleRestaurantName/);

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
  assert.doesNotMatch(countSource, /normalizeHomeGreetingRestaurantName/);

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
  assert.doesNotMatch(insightsSource, /normalizeHomeGreetingRestaurantName/);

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

  // Leave team subtitle restaurant.name alone (pass-through tip candidate).
  assert.match(
    teamSource,
    /subtitle=\{restaurant \? restaurant\.name : t\("team\.subtitle"\)\}/
  );

  // Soft-seq tip adaptation: ApprovalsSection card.title is now pinned by tip
  // #1972 soft-seq (#1049), so do not require the older raw `{card.title}` path.
  assert.match(
    homeSource,
    /normalizeHomeApprovalsCardTitle\(card\.title\)\s*\|\|\s*\n?\s*t\("home\.approvals\.cardTitle\.none"\)/
  );
  assert.doesNotMatch(
    homeSource,
    /<Text style=\{styles\.cardTitle\}>\{card\.title\}<\/Text>/
  );

  const identityCode = identitySource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(identityCode, /presentationAutonomySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationMemorySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationActivitySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationSupportSubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationPrivacySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationInsightsSubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationInventoryCountSubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationSettingsProfileRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationSalesImportRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationAskMiseRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /homeStatusTopRiskIdentity/);
  assert.doesNotMatch(identityCode, /homeStatusRestaurantSummaryIdentity/);
  assert.doesNotMatch(identityCode, /homeStatusWhyItMattersIdentity/);
  assert.doesNotMatch(identityCode, /homeStatusApprovalTitleIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsWhyItMattersIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsRecommendedActionIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsCardTitleIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsApproveButtonTitleIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeStatusLowStockItemNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationDailyReportSalesTopItemNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationInventoryHubItemNameIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);

  assert.equal(normalizeHomeGreetingRestaurantName(restaurantName), restaurantName);
  assert.equal(normalizeHomeGreetingRestaurantName(` ${restaurantName} `), restaurantName);
  assert.equal(normalizeHomeGreetingRestaurantName(`Café ${restaurantName}`), `Café ${restaurantName}`);
});

test("Unicode padding invents via trim and is soft-nulled for Home greeting restaurant names", () => {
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
  assert.equal(asciiTrimHomeGreetingRestaurantName(padded), padded);
  assert.equal(canonicalizeHomeGreetingRestaurantName(padded), null);
  assert.equal(canonicalizeHomeGreetingRestaurantName(nbspName), null);
  assert.equal(normalizeHomeGreetingRestaurantName(padded), null);
  assert.equal(normalizeHomeGreetingRestaurantName(nbspName), null);
  assert.equal(normalizeHomeGreetingRestaurantName(padded) || "FALLBACK", "FALLBACK");

  // Internal Unicode spaces are not stripped; they remain durable content.
  assert.equal(canonicalizeHomeGreetingRestaurantName(internalEm), internalEm);
  assert.equal(normalizeHomeGreetingRestaurantName(internalNbsp), internalNbsp);
  assert.equal(normalizeHomeGreetingRestaurantName(internalEm), internalEm);
});

test("soft empty, controls, and non-strings fail closed for Home greeting restaurant names", () => {
  assert.equal(normalizeHomeGreetingRestaurantName(undefined), null);
  assert.equal(normalizeHomeGreetingRestaurantName(null), null);
  assert.equal(normalizeHomeGreetingRestaurantName(""), null);
  assert.equal(normalizeHomeGreetingRestaurantName("   "), null);
  assert.equal(normalizeHomeGreetingRestaurantName(123 as unknown as string), null);
  assert.equal(normalizeHomeGreetingRestaurantName(`\u0001${restaurantName}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizeHomeGreetingRestaurantName(`${restaurantName}\t`), restaurantName);
  assert.equal(normalizeHomeGreetingRestaurantName(`${restaurantName}\u0007`), null);
  assert.equal(normalizeHomeGreetingRestaurantName(em), null);
});

test("Home greeting bypass proof: empty and Unicode-only-space names soft-null to localized none", () => {
  // Prior always-interpolate path would still render home.greeting.subtext with
  // blank-looking restaurant identity when a restaurant object existed.
  assert.equal(normalizeHomeGreetingRestaurantName(""), null);
  assert.equal(normalizeHomeGreetingRestaurantName(em), null);
  assert.equal(normalizeHomeGreetingRestaurantName(nbsp), null);
  assert.match(homeSource, /homeGreetingRestaurantName\s*\?\s*t\("home\.greeting\.subtext"/);
  assert.match(homeSource, /:\s*t\("home\.greeting\.subtext\.none"\)/);
});

test("Home greeting restaurant-name identity refuses Unicode inventing equality", () => {
  const padded = `${em}${restaurantName}${em}`;
  assert.notEqual(asciiTrimHomeGreetingRestaurantName(padded), padded.trim());
  assert.equal(normalizeHomeGreetingRestaurantName(padded), null);
  assert.equal(normalizeHomeGreetingRestaurantName(`\t${restaurantName}\n`), restaurantName);
});
