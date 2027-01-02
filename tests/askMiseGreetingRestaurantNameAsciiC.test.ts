import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiTrimAskMiseGreetingRestaurantName,
  canonicalizeAskMiseGreetingRestaurantName,
  normalizeAskMiseGreetingRestaurantName
} from "../services/domain/presentationAskMiseGreetingRestaurantNameIdentity";

const identitySource = readFileSync(
  new URL("../services/domain/presentationAskMiseGreetingRestaurantNameIdentity.ts", import.meta.url),
  "utf8"
);
const askMiseSource = readFileSync(new URL("../app/ask-mise.tsx", import.meta.url), "utf8");
const catalogSource = readFileSync(new URL("../i18n/catalog.ts", import.meta.url), "utf8");
const homeSource = readFileSync(new URL("../app/(tabs)/home.tsx", import.meta.url), "utf8");
const autonomySource = readFileSync(new URL("../app/settings/autonomy.tsx", import.meta.url), "utf8");
const memorySource = readFileSync(new URL("../app/more/restaurant-memory.tsx", import.meta.url), "utf8");
const activitySource = readFileSync(new URL("../app/more/activity.tsx", import.meta.url), "utf8");
const supportSource = readFileSync(new URL("../app/settings/support.tsx", import.meta.url), "utf8");
const privacySource = readFileSync(new URL("../app/settings/privacy.tsx", import.meta.url), "utf8");
const countSource = readFileSync(new URL("../app/inventory/count.tsx", import.meta.url), "utf8");
const insightsSource = readFileSync(new URL("../app/(tabs)/insights.tsx", import.meta.url), "utf8");
const settingsSource = readFileSync(new URL("../app/(tabs)/settings.tsx", import.meta.url), "utf8");
const teamSource = readFileSync(new URL("../app/settings/team.tsx", import.meta.url), "utf8");

const restaurantName = "Luna Bistro";
const em = "\u2003";
const nbsp = "\u00a0";

test("MISE-005WK pins Ask Mise greeting restaurant.name to ASCII C", () => {
  assert.match(identitySource, /MISE-005WK/);
  assert.match(askMiseSource, /MISE-005WK/);

  assert.match(
    identitySource,
    /export function asciiTrimAskMiseGreetingRestaurantName\(value: string\) \{\s*return value\.replace\(\/\^\[ \\t\\n\\r\\f\\v\]\+/
  );

  assert.match(
    askMiseSource,
    /from "\.\.\/services\/domain\/presentationAskMiseGreetingRestaurantNameIdentity"/
  );
  assert.match(askMiseSource, /normalizeAskMiseGreetingRestaurantName\(/);
  assert.match(
    askMiseSource,
    /askGreetingRestaurantName\s*\?\s*t\("ask\.greeting\.body"/
  );
  assert.match(askMiseSource, /restaurant: askGreetingRestaurantName/);
  assert.match(askMiseSource, /t\("ask\.greeting\.body\.none"\)/);
  assert.doesNotMatch(
    askMiseSource,
    /t\("ask\.greeting\.body", \{\s*restaurant: restaurant\.name/
  );

  assert.match(
    catalogSource,
    /"ask\.greeting\.body\.none": "I have today’s board in mind\. Ask about priorities, stock, orders, or today’s sales\."/
  );
  assert.match(
    catalogSource,
    /"ask\.greeting\.body\.none": "Tengo el tablero de hoy en mente\. Pregunta por prioridades, stock, pedidos o las ventas de hoy\."/
  );
  assert.match(catalogSource, /"ask\.greeting\.body\.none": "我已掌握今日看板。可以问我优先事项、库存、订单或今日销售。"/);

  // Soft-seq tip invent leave-alone adaptation: tip already owns Home greeting
  // restaurant.name ASCII C (#1980 / soft-seq of #1044). Preserve that tip path
  // rather than requiring the older alone-OK raw
  // `t("home.greeting.subtext", { restaurant: restaurant.name })` gate.
  assert.match(homeSource, /normalizeHomeGreetingRestaurantName\(/);
  assert.match(
    homeSource,
    /homeGreetingRestaurantName\s*\?\s*t\("home\.greeting\.subtext", \{\s*restaurant: homeGreetingRestaurantName/
  );
  assert.doesNotMatch(
    homeSource,
    /t\("home\.greeting\.subtext", \{\s*restaurant: restaurant\.name\s*\}\)/
  );

  // Soft-seq tip invent leave-alone adaptation: tip already owns Autonomy
  // subtitle restaurant.name ASCII C (#1996 / soft-seq of #1043).
  assert.match(autonomySource, /normalizeAutonomySubtitleRestaurantName\(/);
  assert.doesNotMatch(
    autonomySource,
    /restaurant\s*\?\s*t\("autonomy\.subtitle", \{\s*restaurant: restaurant\.name/
  );

  // Soft-seq tip invent leave-alone adaptation: tip already owns Restaurant
  // Memory subtitle restaurant.name ASCII C (#1998 / soft-seq of #1042).
  assert.match(memorySource, /normalizeMemorySubtitleRestaurantName\(/);
  assert.doesNotMatch(
    memorySource,
    /restaurant\s*\?\s*t\("memory\.subtitle", \{\s*restaurant: restaurant\.name/
  );

  // Soft-seq tip invent leave-alone adaptation: tip already owns Activity
  // History subtitle restaurant.name ASCII C (#1999 / soft-seq of #1041).
  assert.match(activitySource, /normalizeActivitySubtitleRestaurantName\(/);
  assert.doesNotMatch(
    activitySource,
    /restaurant\s*\?\s*t\("activity\.subtitle", \{\s*restaurant: restaurant\.name/
  );

  // Soft-seq tip invent leave-alone adaptation: tip already owns Support
  // Settings subtitle restaurant.name ASCII C (#2000 / soft-seq of #1039).
  assert.match(supportSource, /normalizeSupportSubtitleRestaurantName\(/);
  assert.doesNotMatch(
    supportSource,
    /signedIn && restaurant\s*\?\s*t\("support\.subtitleRestaurant", \{\s*restaurant: restaurant\.name/
  );

  // Soft-seq tip invent leave-alone adaptation: tip already owns Privacy
  // Settings subtitle restaurant.name ASCII C (#2001 / soft-seq of #1036).
  assert.match(privacySource, /normalizePrivacySubtitleRestaurantName\(/);
  assert.doesNotMatch(
    privacySource,
    /signedIn && restaurant\s*\?\s*t\("privacy\.subtitleRestaurant", \{\s*restaurant: restaurant\.name/
  );

  // Soft-seq tip invent leave-alone adaptation: tip already owns Inventory
  // Count subtitle restaurant.name ASCII C (#2002 / soft-seq of #1040).
  assert.match(countSource, /normalizeInventoryCountSubtitleRestaurantName\(/);
  assert.doesNotMatch(
    countSource,
    /t\("inventory\.count\.subtitleRestaurant", \{\s*restaurant: restaurant\.name/
  );

  // Soft-seq tip invent leave-alone adaptation: tip already owns Insights hub
  // subtitle restaurant.name ASCII C (#2003 / soft-seq of #1037) and cuisine
  // ASCII C (#2004 / soft-seq of #1029).
  assert.match(insightsSource, /normalizeInsightsSubtitleRestaurantName\(/);
  assert.match(insightsSource, /normalizeInsightsSubtitleCuisine\(/);
  assert.match(
    insightsSource,
    /restaurant && insightsSubtitleRestaurantName\s*\?\s*t\("insights\.subtitleRestaurantStyle"/
  );
  assert.doesNotMatch(
    insightsSource,
    /restaurant\s*\?\s*t\("insights\.subtitleRestaurantStyle", \{\s*restaurant: restaurant\.name/
  );
  assert.doesNotMatch(
    insightsSource,
    /serviceLabel \?\? restaurant\.cuisine_type \?\? t\("settings\.profile\.cuisineFallback"\)/
  );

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

  // Leave team subtitle restaurant.name alone (pass-through tip candidate).
  assert.match(
    teamSource,
    /subtitle=\{restaurant \? restaurant\.name : t\("team\.subtitle"\)\}/
  );

  // Soft-seq tip adaptation: ApprovalsSection card.title is now pinned by tip
  // #1972 soft-seq (#1049), so do not require the older raw `{card.title}` path.
  assert.match(homeSource, /normalizeHomeApprovalsCardTitle\(/);
  assert.doesNotMatch(askMiseSource, /normalizeHomeApprovalsCardTitle/);

  const identityCode = identitySource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(identityCode, /presentationHomeGreetingRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationAutonomySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationMemorySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationActivitySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationSupportSubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationPrivacySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationInsightsSubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationInsightsSubtitleCuisineIdentity/);
  assert.doesNotMatch(identityCode, /presentationInventoryCountSubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationSettingsProfileRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationSalesImportRestaurantNameIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);

  assert.equal(normalizeAskMiseGreetingRestaurantName(restaurantName), restaurantName);
  assert.equal(normalizeAskMiseGreetingRestaurantName(` ${restaurantName} `), restaurantName);
  assert.equal(normalizeAskMiseGreetingRestaurantName(`Café ${restaurantName}`), `Café ${restaurantName}`);
});

test("Unicode padding invents via trim and is soft-nulled for Ask Mise greeting restaurant names", () => {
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
  assert.equal(asciiTrimAskMiseGreetingRestaurantName(padded), padded);
  assert.equal(canonicalizeAskMiseGreetingRestaurantName(padded), null);
  assert.equal(canonicalizeAskMiseGreetingRestaurantName(nbspName), null);
  assert.equal(normalizeAskMiseGreetingRestaurantName(padded), null);
  assert.equal(normalizeAskMiseGreetingRestaurantName(nbspName), null);
  assert.equal(normalizeAskMiseGreetingRestaurantName(padded) || "FALLBACK", "FALLBACK");

  // Internal Unicode spaces are not stripped; they remain durable content.
  assert.equal(canonicalizeAskMiseGreetingRestaurantName(internalEm), internalEm);
  assert.equal(normalizeAskMiseGreetingRestaurantName(internalNbsp), internalNbsp);
  assert.equal(normalizeAskMiseGreetingRestaurantName(internalEm), internalEm);
});

test("soft empty, controls, and non-strings fail closed for Ask Mise greeting restaurant names", () => {
  assert.equal(normalizeAskMiseGreetingRestaurantName(undefined), null);
  assert.equal(normalizeAskMiseGreetingRestaurantName(null), null);
  assert.equal(normalizeAskMiseGreetingRestaurantName(""), null);
  assert.equal(normalizeAskMiseGreetingRestaurantName("   "), null);
  assert.equal(normalizeAskMiseGreetingRestaurantName(123 as unknown as string), null);
  assert.equal(normalizeAskMiseGreetingRestaurantName(`\u0001${restaurantName}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizeAskMiseGreetingRestaurantName(`${restaurantName}\t`), restaurantName);
  assert.equal(normalizeAskMiseGreetingRestaurantName(`${restaurantName}\u0007`), null);
  assert.equal(normalizeAskMiseGreetingRestaurantName(em), null);
});

test("Ask Mise greeting bypass proof: empty and Unicode-only-space names soft-null to localized none", () => {
  // Prior always-interpolate path would still render ask.greeting.body with
  // blank-looking restaurant identity when a restaurant object existed.
  assert.equal(normalizeAskMiseGreetingRestaurantName(""), null);
  assert.equal(normalizeAskMiseGreetingRestaurantName(em), null);
  assert.equal(normalizeAskMiseGreetingRestaurantName(nbsp), null);
  assert.match(askMiseSource, /askGreetingRestaurantName\s*\?\s*t\("ask\.greeting\.body"/);
  assert.match(askMiseSource, /:\s*t\("ask\.greeting\.body\.none"\)/);
});

test("Ask Mise greeting restaurant-name identity refuses Unicode inventing equality", () => {
  const padded = `${em}${restaurantName}${em}`;
  assert.notEqual(asciiTrimAskMiseGreetingRestaurantName(padded), padded.trim());
  assert.equal(normalizeAskMiseGreetingRestaurantName(padded), null);
  assert.equal(normalizeAskMiseGreetingRestaurantName(`\t${restaurantName}\n`), restaurantName);
});
