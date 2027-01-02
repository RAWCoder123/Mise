import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiTrimSettingsProfileRestaurantName,
  canonicalizeSettingsProfileRestaurantName,
  normalizeSettingsProfileRestaurantName
} from "../services/domain/presentationSettingsProfileRestaurantNameIdentity";

const identitySource = readFileSync(
  new URL("../services/domain/presentationSettingsProfileRestaurantNameIdentity.ts", import.meta.url),
  "utf8"
);
const settingsSource = readFileSync(new URL("../app/(tabs)/settings.tsx", import.meta.url), "utf8");
const salesImportSource = readFileSync(
  new URL("../app/settings/sales-import.tsx", import.meta.url),
  "utf8"
);
const homeSource = readFileSync(new URL("../app/(tabs)/home.tsx", import.meta.url), "utf8");
const askMiseSource = readFileSync(new URL("../app/ask-mise.tsx", import.meta.url), "utf8");
const askMiseAnswerSource = readFileSync(new URL("../services/ai/askMise.ts", import.meta.url), "utf8");
const autonomySource = readFileSync(new URL("../app/settings/autonomy.tsx", import.meta.url), "utf8");
const memorySource = readFileSync(new URL("../app/more/restaurant-memory.tsx", import.meta.url), "utf8");
const activitySource = readFileSync(new URL("../app/more/activity.tsx", import.meta.url), "utf8");
const supportSource = readFileSync(new URL("../app/settings/support.tsx", import.meta.url), "utf8");
const privacySource = readFileSync(new URL("../app/settings/privacy.tsx", import.meta.url), "utf8");
const countSource = readFileSync(new URL("../app/inventory/count.tsx", import.meta.url), "utf8");
const insightsSource = readFileSync(new URL("../app/(tabs)/insights.tsx", import.meta.url), "utf8");
const brandingSource = readFileSync(new URL("../utils/restaurantBranding.ts", import.meta.url), "utf8");
const todaySource = readFileSync(new URL("../app/(tabs)/today.tsx", import.meta.url), "utf8");

const restaurantName = "Luna Bistro";
const em = "\u2003";
const nbsp = "\u00a0";

test("MISE-005VM pins Settings profile restaurant name to ASCII C", () => {
  assert.match(identitySource, /MISE-005VM/);
  assert.match(settingsSource, /MISE-005VM/);

  assert.match(
    identitySource,
    /export function asciiTrimSettingsProfileRestaurantName\(value: string\) \{\s*return value\.replace\(\/\^\[ \\t\\n\\r\\f\\v\]\+/
  );
  assert.ok(identitySource.includes("/[\\u0000-\\u001f\\u007f]/"));
  // Single-line restaurant-name tips preserve NBSP — do not fold into plain space.
  assert.ok(!identitySource.includes('.replace(/\\u00a0/g, " ")'));
  const trimFn = identitySource.slice(
    identitySource.indexOf("export function asciiTrimSettingsProfileRestaurantName("),
    identitySource.indexOf("function hasControlCharacters(")
  );
  assert.doesNotMatch(trimFn, /\.trim\(\)/);
  assert.doesNotMatch(trimFn, /\\s/);
  assert.doesNotMatch(trimFn, /\.toLowerCase\(\)/);

  assert.match(
    settingsSource,
    /from "\.\.\/\.\.\/services\/domain\/presentationSettingsProfileRestaurantNameIdentity"/
  );
  assert.match(settingsSource, /normalizeSettingsProfileRestaurantName\(/);
  assert.match(
    settingsSource,
    /normalizeSettingsProfileRestaurantName\(restaurant\?\.name\) \|\|\s*t\("settings\.profile\.noRestaurant"\)/
  );
  assert.doesNotMatch(
    settingsSource,
    /restaurant\?\.name \?\? t\("settings\.profile\.noRestaurant"\)/
  );

  // Soft-seq preserves tip hub-unavailable / soft-refresh chrome on the shared
  // Settings hub rather than alone-OK draft #1021's simpler loadError boolean.
  assert.match(settingsSource, /hubLoadErrorRestaurantId/);
  assert.match(settingsSource, /clearSessionAfterAccountDeletion/);
  assert.match(settingsSource, /settings\.account\.terms\.title/);
  assert.match(settingsSource, /presentRestaurantScopedHubActionsEditable\(/);

  // Leave sibling Settings / workspace fields alone on tip.
  assert.match(
    settingsSource,
    /user\?\.email\?\.trim\(\) \|\| t\("settings\.account\.emailMissing"\)/
  );
  assert.match(
    settingsSource,
    /user\?\.name\?\.trim\(\) \|\| t\("settings\.account\.title"\)/
  );
  assert.match(
    settingsSource,
    /item\.cuisine_type \?\? t\("settings\.workspace\.metaFallback"\)/
  );
  assert.match(settingsSource, /\{item\.name\}/);

  // Leave Sales Import hero restaurant.name tip path on open #1022 (still ?? on tip).
  assert.match(
    salesImportSource,
    /restaurant\?\.name \?\? t\("common\.notSet"\)/
  );
  assert.doesNotMatch(salesImportSource, /normalizeSettingsProfileRestaurantName/);

  // Leave Today screen title restaurant-name tip path on open #968.
  assert.match(todaySource, /title=\{t\("nav\.today"\)\}/);
  assert.doesNotMatch(todaySource, /normalizeSettingsProfileRestaurantName/);
  assert.doesNotMatch(todaySource, /normalizeTodayScreenTitleRestaurantName/);

  // Leave restaurant branding initials tip path on open #967.
  assert.match(brandingSource, /export function restaurantInitials\(/);
  assert.doesNotMatch(brandingSource, /normalizeSettingsProfileRestaurantName/);

  // Soft-seq tip invent leave-alone adaptation: tip already owns Home greeting
  // restaurant.name ASCII C (#1980 / soft-seq of #1044).
  assert.match(homeSource, /normalizeHomeGreetingRestaurantName\(/);
  assert.match(
    homeSource,
    /homeGreetingRestaurantName\s*\?\s*t\("home\.greeting\.subtext", \{\s*restaurant: homeGreetingRestaurantName/
  );
  assert.doesNotMatch(
    homeSource,
    /t\("home\.greeting\.subtext", \{\s*restaurant: restaurant\.name\s*\}\)/
  );
  assert.doesNotMatch(homeSource, /normalizeSettingsProfileRestaurantName/);

  // Soft-seq tip invent leave-alone adaptation: tip already owns Ask Mise
  // greeting restaurant.name ASCII C (#2005 / soft-seq of #1045).
  assert.match(askMiseSource, /normalizeAskMiseGreetingRestaurantName\(/);
  assert.match(
    askMiseSource,
    /askGreetingRestaurantName\s*\?\s*t\("ask\.greeting\.body"/
  );
  assert.doesNotMatch(
    askMiseSource,
    /t\("ask\.greeting\.body", \{\s*restaurant: restaurant\.name/
  );
  assert.doesNotMatch(askMiseSource, /normalizeSettingsProfileRestaurantName/);

  // Soft-seq tip invent leave-alone adaptation: tip already owns Ask Mise
  // thinkingSteps + briefing.lead restaurant.name ASCII C (#2006 / #2007).
  assert.match(askMiseAnswerSource, /normalizeAskMiseThinkingRestaurantName\(/);
  assert.match(askMiseAnswerSource, /normalizeAskMiseBriefingLeadRestaurantName\(/);
  assert.match(
    askMiseAnswerSource,
    /briefingLeadRestaurantName\s*\?\s*t\("ask\.answer\.briefing\.lead"/
  );
  assert.doesNotMatch(askMiseAnswerSource, /normalizeSettingsProfileRestaurantName/);

  // Soft-seq tip invent leave-alone adaptation: tip already owns Autonomy /
  // Memory / Activity / Support / Privacy / Inventory Count / Insights
  // restaurant-name (+ cuisine) ASCII C pins.
  assert.match(autonomySource, /normalizeAutonomySubtitleRestaurantName\(/);
  assert.doesNotMatch(autonomySource, /normalizeSettingsProfileRestaurantName/);
  assert.match(memorySource, /normalizeMemorySubtitleRestaurantName\(/);
  assert.doesNotMatch(memorySource, /normalizeSettingsProfileRestaurantName/);
  assert.match(activitySource, /normalizeActivitySubtitleRestaurantName\(/);
  assert.doesNotMatch(activitySource, /normalizeSettingsProfileRestaurantName/);
  assert.match(supportSource, /normalizeSupportSubtitleRestaurantName\(/);
  assert.doesNotMatch(supportSource, /normalizeSettingsProfileRestaurantName/);
  assert.match(privacySource, /normalizePrivacySubtitleRestaurantName\(/);
  assert.doesNotMatch(privacySource, /normalizeSettingsProfileRestaurantName/);
  assert.match(countSource, /normalizeInventoryCountSubtitleRestaurantName\(/);
  assert.doesNotMatch(countSource, /normalizeSettingsProfileRestaurantName/);
  assert.match(insightsSource, /normalizeInsightsSubtitleRestaurantName\(/);
  assert.match(insightsSource, /normalizeInsightsSubtitleCuisine\(/);
  assert.doesNotMatch(insightsSource, /normalizeSettingsProfileRestaurantName/);

  // Leave Insights profile restaurant-name tip path on open #969.
  assert.match(
    insightsSource,
    /restaurantName=\{restaurant\?\.name \?\? null\}/
  );

  const identityCode = identitySource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(identityCode, /presentationInsightsProfileRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationTodayScreenTitleIdentity/);
  assert.doesNotMatch(identityCode, /presentationSalesImportRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeGreetingRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationAskMiseGreetingRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationAskMiseThinkingRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationAskMiseBriefingLeadRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationAutonomySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationMemorySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationActivitySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationSupportSubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationPrivacySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationInsightsSubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationInsightsSubtitleCuisineIdentity/);
  assert.doesNotMatch(identityCode, /presentationInventoryCountSubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /restaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationSettingsAccountEmailLabelIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);
});

test("ASCII C prep keeps ordinary Settings profile restaurant names stable", () => {
  assert.equal(asciiTrimSettingsProfileRestaurantName(`  ${restaurantName}  `), restaurantName);
  assert.equal(asciiTrimSettingsProfileRestaurantName(`\t${restaurantName}\n`), restaurantName);
  assert.equal(canonicalizeSettingsProfileRestaurantName(`  ${restaurantName}  `), restaurantName);
  assert.equal(normalizeSettingsProfileRestaurantName(`  ${restaurantName}  `), restaurantName);
  assert.equal(normalizeSettingsProfileRestaurantName("Harbor Cafe"), "Harbor Cafe");
});

test("Unicode-only space cannot bypass the localized Settings noRestaurant fallback", () => {
  const unicodeOnly = `${em}${em}`;
  const nbspOnly = `${nbsp}`;
  const empty = "";
  // Simulate the prior `??` row with a typed nullable candidate so empty
  // string remains a reachable non-nullish bypass in TypeScript.
  const priorDisplay = (value: string | null | undefined) => value ?? "FALLBACK";

  // Bypass proof: non-nullish Unicode-only space / empty string skip ?? fallback.
  assert.equal(priorDisplay(unicodeOnly), unicodeOnly);
  assert.equal(priorDisplay(nbspOnly), nbspOnly);
  assert.equal(priorDisplay(empty), empty);
  assert.notEqual(priorDisplay(unicodeOnly), "FALLBACK");
  assert.notEqual(priorDisplay(empty), "FALLBACK");

  // Soft-null restores the intentional localized noRestaurant fallback.
  assert.equal(normalizeSettingsProfileRestaurantName(unicodeOnly), null);
  assert.equal(normalizeSettingsProfileRestaurantName(nbspOnly), null);
  assert.equal(normalizeSettingsProfileRestaurantName(unicodeOnly) || "FALLBACK", "FALLBACK");
  assert.equal(normalizeSettingsProfileRestaurantName("   ") || "FALLBACK", "FALLBACK");
  assert.equal(normalizeSettingsProfileRestaurantName(empty) || "FALLBACK", "FALLBACK");
});

test("Unicode em-space / NBSP padding cannot invent clean Settings profile restaurant names", () => {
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
  assert.equal(asciiTrimSettingsProfileRestaurantName(padded), padded);
  assert.equal(canonicalizeSettingsProfileRestaurantName(padded), null);
  assert.equal(canonicalizeSettingsProfileRestaurantName(nbspName), null);
  assert.equal(normalizeSettingsProfileRestaurantName(padded), null);
  assert.equal(normalizeSettingsProfileRestaurantName(nbspName), null);
  assert.equal(normalizeSettingsProfileRestaurantName(padded) || "FALLBACK", "FALLBACK");

  // Internal Unicode spaces are not stripped; they remain durable content.
  assert.equal(canonicalizeSettingsProfileRestaurantName(internalEm), internalEm);
  assert.equal(normalizeSettingsProfileRestaurantName(internalNbsp), internalNbsp);
  assert.equal(normalizeSettingsProfileRestaurantName(internalEm), internalEm);
});

test("soft empty, controls, and non-strings fail closed for Settings profile restaurant name", () => {
  assert.equal(normalizeSettingsProfileRestaurantName(undefined), null);
  assert.equal(normalizeSettingsProfileRestaurantName(null), null);
  assert.equal(normalizeSettingsProfileRestaurantName(""), null);
  assert.equal(normalizeSettingsProfileRestaurantName("   "), null);
  assert.equal(normalizeSettingsProfileRestaurantName(123 as unknown as string), null);
  assert.equal(normalizeSettingsProfileRestaurantName(`\u0001${restaurantName}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizeSettingsProfileRestaurantName(`${restaurantName}\t`), restaurantName);
  assert.equal(normalizeSettingsProfileRestaurantName(`${restaurantName}\u0007`), null);
  assert.equal(normalizeSettingsProfileRestaurantName(em), null);
});
