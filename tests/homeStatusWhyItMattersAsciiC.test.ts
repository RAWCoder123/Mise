import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  canonicalHomeStatusWhyItMatters,
  normalizeHomeStatusWhyItMatters
} from "../services/domain/homeStatusWhyItMattersIdentity";

const identitySource = readFileSync(
  new URL("../services/domain/homeStatusWhyItMattersIdentity.ts", import.meta.url),
  "utf8"
);
const homeSource = readFileSync(new URL("../app/(tabs)/home.tsx", import.meta.url), "utf8");

const whyItMatters = "Lunch usage was 24% above forecast.";
const em = "\u2003";
const nbsp = "\u00a0";

test("MISE-005YD pins Home StatusNotice primaryApproval.whyItMatters to ASCII C", () => {
  assert.match(identitySource, /MISE-005YD/);
  assert.match(homeSource, /MISE-005YD/);

  assert.match(
    identitySource,
    /export function canonicalHomeStatusWhyItMatters\(value: string\) \{\s*return value\s*\.replace\(\/\\u00a0\/g, " "\)/
  );

  assert.match(
    homeSource,
    /from "\.\.\/\.\.\/services\/domain\/homeStatusWhyItMattersIdentity"/
  );
  assert.match(homeSource, /normalizeHomeStatusWhyItMatters\(/);
  assert.match(
    homeSource,
    /approvalWhyItMatters\s*\|\|\s*restaurantStatusSummary\s*\|\|\s*t\(statusKey\)/
  );
  assert.doesNotMatch(
    homeSource,
    /primaryApproval\?\.whyItMatters\s*\?\?\s*brief\.restaurantStatus\.summary/
  );

  // Soft-seq tip adaptation: tip #1975 already owns StatusNotice approval
  // titles, ApprovalsSection whyItMatters / recommendedAction / card.title /
  // approve-button a11y ASCII C, Home POS/Gmail connection-failure StatusNotice
  // titles, and pilot-readiness / purchase-authority recovery chrome. Soft-seq
  // StatusNotice summary ASCII C (#1137) now soft-nulls the summary operand
  // into t(statusKey). Preserve those paths rather than requiring the older
  // alone-OK StatusNotice shape from draft #1136.
  assert.match(homeSource, /normalizeHomeStatusApprovalTitle\(/);
  assert.match(homeSource, /normalizeHomeStatusRestaurantSummary\(/);
  assert.match(homeSource, /normalizeHomeApprovalsWhyItMatters\(/);
  assert.match(homeSource, /normalizeHomeApprovalsRecommendedAction\(/);
  assert.match(homeSource, /normalizeHomeApprovalsCardTitle\(/);
  assert.match(homeSource, /normalizeHomeApprovalsApproveButtonTitle\(/);
  assert.match(homeSource, /home\.alert\.posSync\.title/);
  assert.match(homeSource, /home\.alert\.gmailSync\.title/);
  assert.match(
    homeSource,
    /const canOneTap = Boolean\(card\.recommendationId\) && canOneTapRecommend;/
  );
  assert.match(homeSource, /resolvePurchaseAuthorityBlockerRecovery\(/);

  // Soft-seq tip adaptation: stacked Home greeting restaurant.name ASCII C
  // (#1044 soft-seq) now soft-nulls the greeting subtext path.
  assert.match(homeSource, /normalizeHomeGreetingRestaurantName\(/);
  assert.match(homeSource, /t\("home\.greeting\.subtext\.none"\)/);

  // Soft-seq tip adaptation: stacked StatusNotice topRisk ASCII C (#1138)
  // now soft-nulls the topRisk gate ahead of whyItMatters / summary fallthrough.
  assert.match(homeSource, /normalizeHomeStatusTopRisk\(/);

  const identityCode = identitySource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsWhyItMattersIdentity/);
  assert.doesNotMatch(identityCode, /homeStatusApprovalTitleIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsRecommendedActionIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsCardTitleIdentity/);
  assert.doesNotMatch(identityCode, /dailyBriefRecommendedActionEditIdentity/);
  assert.doesNotMatch(identityCode, /operationalFindingRecommendedActionIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);

  assert.equal(normalizeHomeStatusWhyItMatters(whyItMatters), whyItMatters);
  assert.equal(normalizeHomeStatusWhyItMatters(` ${whyItMatters} `), whyItMatters);
  assert.equal(
    normalizeHomeStatusWhyItMatters(`Por qué ${whyItMatters}`),
    `Por qué ${whyItMatters}`
  );
});

test("Unicode padding invents via trim and is soft-nulled for Home StatusNotice whyItMatters", () => {
  const padded = `${em}${whyItMatters}${em}`;
  const nbspWhy = `${nbsp}${whyItMatters}${nbsp}`;
  const internalEm = `Lunch${em}usage was 24% above forecast.`;
  const internalNbsp = `Lunch${nbsp}usage was 24% above forecast.`;
  const multiline = `Lunch usage was 24%\nabove forecast.`;

  // Inventing proof: Unicode trim would invent the clean why-it-matters string.
  assert.equal(padded.trim(), whyItMatters);
  assert.equal(nbspWhy.trim(), whyItMatters);
  assert.equal(Boolean(padded), true);
  assert.equal(Boolean(nbspWhy), true);

  // ASCII C prep refuses that inventing equality for em-space padding.
  assert.equal(canonicalHomeStatusWhyItMatters(padded), padded);
  assert.equal(normalizeHomeStatusWhyItMatters(padded), null);
  assert.equal(normalizeHomeStatusWhyItMatters(padded) || "FALLBACK", "FALLBACK");

  // End NBSP folds to plain space then C-trims to the clean reason (durable
  // fold). Em-space end padding soft-nulls so display cannot invent equality.
  assert.equal(normalizeHomeStatusWhyItMatters(nbspWhy), whyItMatters);

  // Internal Unicode spaces: em-space preserved; NBSP folded to plain space.
  assert.equal(normalizeHomeStatusWhyItMatters(internalEm), internalEm);
  assert.equal(
    normalizeHomeStatusWhyItMatters(internalNbsp),
    "Lunch usage was 24% above forecast."
  );
  assert.equal(normalizeHomeStatusWhyItMatters(multiline), multiline);
});

test("soft empty, controls, and non-strings fail closed for Home StatusNotice whyItMatters", () => {
  assert.equal(normalizeHomeStatusWhyItMatters(undefined), null);
  assert.equal(normalizeHomeStatusWhyItMatters(null), null);
  assert.equal(normalizeHomeStatusWhyItMatters(""), null);
  assert.equal(normalizeHomeStatusWhyItMatters("   "), null);
  assert.equal(normalizeHomeStatusWhyItMatters(123 as unknown as string), null);
  assert.equal(normalizeHomeStatusWhyItMatters(`\u0001${whyItMatters}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizeHomeStatusWhyItMatters(`${whyItMatters}\t`), whyItMatters);
  assert.equal(normalizeHomeStatusWhyItMatters(`${whyItMatters}\u0007`), null);
  assert.equal(normalizeHomeStatusWhyItMatters(em), null);
  // Internal LF/TAB/CR remain allowed (operator_note multiline allowlist).
  assert.equal(
    normalizeHomeStatusWhyItMatters(`Lunch usage was 24%\tabove forecast.`),
    `Lunch usage was 24%\tabove forecast.`
  );
});

test("Home StatusNotice bypass proof: empty and Unicode-only-space whyItMatters soft-null to summary", () => {
  // Prior `??` path still rendered blank-looking StatusNotice message text:
  // empty string and Unicode-only space are non-nullish. Widen to
  // `string | null | undefined` so the proof matches the live optional
  // primaryApproval?.whyItMatters operand (TS otherwise marks `"" ??` unreachable).
  const emptyWhy: string | null | undefined = "";
  const unicodeOnlyWhy: string | null | undefined = em;
  assert.equal(emptyWhy ?? "SUMMARY", "");
  assert.equal(unicodeOnlyWhy ?? "SUMMARY", em);
  assert.equal(Boolean(em), true);
  assert.equal(normalizeHomeStatusWhyItMatters(""), null);
  assert.equal(normalizeHomeStatusWhyItMatters(em), null);
  assert.equal(normalizeHomeStatusWhyItMatters(nbsp), null);
  assert.equal(normalizeHomeStatusWhyItMatters("") || "SUMMARY", "SUMMARY");
  assert.equal(normalizeHomeStatusWhyItMatters(em) || "SUMMARY", "SUMMARY");
  assert.match(
    homeSource,
    /approvalWhyItMatters\s*\|\|\s*restaurantStatusSummary\s*\|\|\s*t\(statusKey\)/
  );
});

test("Home StatusNotice why-it-matters identity refuses Unicode inventing equality", () => {
  const padded = `${em}${whyItMatters}${em}`;
  assert.notEqual(canonicalHomeStatusWhyItMatters(padded), padded.trim());
  assert.equal(normalizeHomeStatusWhyItMatters(padded), null);
  assert.equal(normalizeHomeStatusWhyItMatters(`\t${whyItMatters}\n`), whyItMatters);
});
