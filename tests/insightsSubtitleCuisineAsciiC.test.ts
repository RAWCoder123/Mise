import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiTrimInsightsSubtitleCuisine,
  canonicalizeInsightsSubtitleCuisine,
  normalizeInsightsSubtitleCuisine
} from "../services/domain/presentationInsightsSubtitleCuisineIdentity";

const identitySource = readFileSync(
  new URL("../services/domain/presentationInsightsSubtitleCuisineIdentity.ts", import.meta.url),
  "utf8"
);
const insightsSource = readFileSync(new URL("../app/(tabs)/insights.tsx", import.meta.url), "utf8");
const settingsSource = readFileSync(new URL("../app/(tabs)/settings.tsx", import.meta.url), "utf8");
const countSource = readFileSync(new URL("../app/inventory/count.tsx", import.meta.url), "utf8");
const supportSource = readFileSync(new URL("../app/settings/support.tsx", import.meta.url), "utf8");
const privacySource = readFileSync(new URL("../app/settings/privacy.tsx", import.meta.url), "utf8");
const memorySource = readFileSync(new URL("../app/more/restaurant-memory.tsx", import.meta.url), "utf8");
const autonomySource = readFileSync(new URL("../app/settings/autonomy.tsx", import.meta.url), "utf8");
const activitySource = readFileSync(new URL("../app/more/activity.tsx", import.meta.url), "utf8");
const homeSource = readFileSync(new URL("../app/(tabs)/home.tsx", import.meta.url), "utf8");
const askMiseSource = readFileSync(new URL("../app/ask-mise.tsx", import.meta.url), "utf8");
const salesImportSource = readFileSync(
  new URL("../app/settings/sales-import.tsx", import.meta.url),
  "utf8"
);

const cuisine = "Coastal Seafood";
const em = "\u2003";
const nbsp = "\u00a0";

test("MISE-005VU pins Insights subtitle cuisine_type to ASCII C", () => {
  assert.match(identitySource, /MISE-005VU/);
  assert.match(insightsSource, /MISE-005VU/);

  assert.match(
    identitySource,
    /export function asciiTrimInsightsSubtitleCuisine\(value: string\) \{\s*return value\.replace\(\/\^\[ \\t\\n\\r\\f\\v\]\+/
  );
  assert.ok(identitySource.includes("/[\\u0000-\\u001f\\u007f]/"));
  // Single-line cuisine tips preserve NBSP — do not fold into plain space.
  assert.ok(!identitySource.includes('.replace(/\\u00a0/g, " ")'));
  const trimFn = identitySource.slice(
    identitySource.indexOf("export function asciiTrimInsightsSubtitleCuisine("),
    identitySource.indexOf("function hasControlCharacters(")
  );
  assert.doesNotMatch(trimFn, /\.trim\(\)/);
  assert.doesNotMatch(trimFn, /\\s/);
  assert.doesNotMatch(trimFn, /\.toLowerCase\(\)/);

  assert.match(
    insightsSource,
    /from "\.\.\/\.\.\/services\/domain\/presentationInsightsSubtitleCuisineIdentity"/
  );
  assert.match(insightsSource, /normalizeInsightsSubtitleCuisine\(/);
  assert.match(
    insightsSource,
    /serviceLabel \?\?\s*normalizeInsightsSubtitleCuisine\(restaurant\.cuisine_type\) \?\?\s*t\("settings\.profile\.cuisineFallback"\)/
  );
  assert.doesNotMatch(
    insightsSource,
    /serviceLabel \?\? restaurant\.cuisine_type \?\? t\("settings\.profile\.cuisineFallback"\)/
  );

  // Leave Insights profile cuisine chip on open #970 (still Unicode-trim on tip).
  assert.match(
    insightsSource,
    /cuisineType\?\.trim\(\) \|\| t\("insights\.analytics\.profile\.unknown"\)/
  );

  // Leave Insights profile restaurant-name chip on open #969 (still Unicode-trim on tip).
  assert.match(
    insightsSource,
    /restaurantName\?\.trim\(\) \|\| t\("insights\.analytics\.profile\.unknown"\)/
  );

  // Soft-seq tip invent leave-alone adaptation: tip already owns Insights hub
  // subtitle restaurant.name ASCII C (#2003 / soft-seq of #1037).
  // Preserve that tip path rather than requiring the older alone-OK raw
  // `restaurant: restaurant.name` gate from draft #1029.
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
  assert.doesNotMatch(insightsSource, /restaurant: restaurant\.name/);

  // Leave Settings workspace cuisine meta on open #1023 (still ?? on tip).
  assert.match(
    settingsSource,
    /item\.cuisine_type \?\? t\("settings\.workspace\.metaFallback"\)/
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

  // Soft-seq tip invent leave-alone adaptation: tip already owns Support /
  // Privacy / Memory / Autonomy / Activity / Inventory Count subtitle
  // restaurant.name and Home greeting ASCII C. Preserve those tip paths and
  // keep cuisine normalize out of those screens.
  assert.match(supportSource, /normalizeSupportSubtitleRestaurantName\(/);
  assert.doesNotMatch(supportSource, /normalizeInsightsSubtitleCuisine/);
  assert.match(privacySource, /normalizePrivacySubtitleRestaurantName\(/);
  assert.doesNotMatch(privacySource, /normalizeInsightsSubtitleCuisine/);
  assert.match(memorySource, /normalizeMemorySubtitleRestaurantName\(/);
  assert.doesNotMatch(memorySource, /normalizeInsightsSubtitleCuisine/);
  assert.match(autonomySource, /normalizeAutonomySubtitleRestaurantName\(/);
  assert.doesNotMatch(autonomySource, /normalizeInsightsSubtitleCuisine/);
  assert.match(activitySource, /normalizeActivitySubtitleRestaurantName\(/);
  assert.doesNotMatch(activitySource, /normalizeInsightsSubtitleCuisine/);
  assert.match(countSource, /normalizeInventoryCountSubtitleRestaurantName\(/);
  assert.doesNotMatch(countSource, /normalizeInsightsSubtitleCuisine/);
  assert.match(homeSource, /normalizeHomeGreetingRestaurantName\(/);
  assert.doesNotMatch(homeSource, /normalizeInsightsSubtitleCuisine/);

  assert.doesNotMatch(insightsSource, /normalizeOrdersDetailTitleSupplierName/);
  assert.doesNotMatch(insightsSource, /presentationSupplierDraftLineIdentity/);
  assert.doesNotMatch(insightsSource, /orderPresentationLineIdentity/);

  const identityCode = identitySource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(identityCode, /presentationInsightsProfileCuisineTypeIdentity/);
  assert.doesNotMatch(identityCode, /presentationInsightsProfileRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationInsightsSubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationSettingsWorkspaceCuisineIdentity/);
  assert.doesNotMatch(identityCode, /presentationSettingsProfileRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationSalesImportRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationTodayScreenTitleIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeGreetingRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationAskMiseRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /restaurantNameIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);
});

test("ASCII C prep keeps ordinary Insights subtitle cuisine labels stable", () => {
  assert.equal(asciiTrimInsightsSubtitleCuisine(`  ${cuisine}  `), cuisine);
  assert.equal(asciiTrimInsightsSubtitleCuisine(`\t${cuisine}\n`), cuisine);
  assert.equal(canonicalizeInsightsSubtitleCuisine(`  ${cuisine}  `), cuisine);
  assert.equal(normalizeInsightsSubtitleCuisine(`  ${cuisine}  `), cuisine);
  assert.equal(normalizeInsightsSubtitleCuisine("Italian"), "Italian");
});

test("Unicode-only space cannot bypass the localized Insights subtitle cuisineFallback", () => {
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

  // Soft-null restores the intentional localized cuisineFallback.
  assert.equal(normalizeInsightsSubtitleCuisine(unicodeOnly), null);
  assert.equal(normalizeInsightsSubtitleCuisine(nbspOnly), null);
  assert.equal(normalizeInsightsSubtitleCuisine(unicodeOnly) ?? "FALLBACK", "FALLBACK");
  assert.equal(normalizeInsightsSubtitleCuisine("   ") ?? "FALLBACK", "FALLBACK");
  assert.equal(normalizeInsightsSubtitleCuisine(empty) ?? "FALLBACK", "FALLBACK");
});

test("Unicode em-space / NBSP padding cannot invent clean Insights subtitle cuisine labels", () => {
  const padded = `${em}${cuisine}${em}`;
  const nbspCuisine = `${nbsp}${cuisine}${nbsp}`;
  const internalEm = `Coastal${em}Seafood`;
  const internalNbsp = `Coastal${nbsp}Seafood`;

  // Inventing proof: Unicode trim would invent the clean cuisine label.
  assert.equal(padded.trim(), cuisine);
  assert.equal(nbspCuisine.trim(), cuisine);
  assert.equal(Boolean(padded), true);
  assert.equal(Boolean(nbspCuisine), true);

  // ASCII C prep refuses that inventing equality.
  assert.equal(asciiTrimInsightsSubtitleCuisine(padded), padded);
  assert.equal(canonicalizeInsightsSubtitleCuisine(padded), null);
  assert.equal(canonicalizeInsightsSubtitleCuisine(nbspCuisine), null);
  assert.equal(normalizeInsightsSubtitleCuisine(padded), null);
  assert.equal(normalizeInsightsSubtitleCuisine(nbspCuisine), null);
  assert.equal(normalizeInsightsSubtitleCuisine(padded) ?? "FALLBACK", "FALLBACK");

  // Internal Unicode spaces are not stripped; they remain durable content.
  assert.equal(canonicalizeInsightsSubtitleCuisine(internalEm), internalEm);
  assert.equal(normalizeInsightsSubtitleCuisine(internalNbsp), internalNbsp);
  assert.equal(normalizeInsightsSubtitleCuisine(internalEm), internalEm);
});

test("soft empty, controls, and non-strings fail closed for Insights subtitle cuisine", () => {
  assert.equal(normalizeInsightsSubtitleCuisine(undefined), null);
  assert.equal(normalizeInsightsSubtitleCuisine(null), null);
  assert.equal(normalizeInsightsSubtitleCuisine(""), null);
  assert.equal(normalizeInsightsSubtitleCuisine("   "), null);
  assert.equal(normalizeInsightsSubtitleCuisine(123 as unknown as string), null);
  assert.equal(normalizeInsightsSubtitleCuisine(`\u0001${cuisine}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizeInsightsSubtitleCuisine(`${cuisine}\t`), cuisine);
  assert.equal(normalizeInsightsSubtitleCuisine(`${cuisine}\u0007`), null);
  assert.equal(normalizeInsightsSubtitleCuisine(em), null);
});
