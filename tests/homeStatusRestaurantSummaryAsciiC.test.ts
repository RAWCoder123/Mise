import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  canonicalHomeStatusRestaurantSummary,
  normalizeHomeStatusRestaurantSummary
} from "../services/domain/homeStatusRestaurantSummaryIdentity";

const identitySource = readFileSync(
  new URL("../services/domain/homeStatusRestaurantSummaryIdentity.ts", import.meta.url),
  "utf8"
);
const homeSource = readFileSync(new URL("../app/(tabs)/home.tsx", import.meta.url), "utf8");

const summary =
  "Attention needed: 1 approval and 2 inventory watch items are open.";
const em = "\u2003";
const nbsp = "\u00a0";

test("MISE-005YE pins Home StatusNotice restaurantStatus.summary to ASCII C", () => {
  assert.match(identitySource, /MISE-005YE/);
  assert.match(homeSource, /MISE-005YE/);

  assert.match(
    identitySource,
    /export function canonicalHomeStatusRestaurantSummary\(value: string\) \{\s*return value\s*\.replace\(\/\\u00a0\/g, " "\)/
  );

  assert.match(
    homeSource,
    /from "\.\.\/\.\.\/services\/domain\/homeStatusRestaurantSummaryIdentity"/
  );
  assert.match(homeSource, /normalizeHomeStatusRestaurantSummary\(/);
  assert.match(
    homeSource,
    /approvalWhyItMatters\s*\|\|\s*restaurantStatusSummary\s*\|\|\s*t\(statusKey\)/
  );
  assert.doesNotMatch(
    homeSource,
    /approvalWhyItMatters\s*\|\|\s*brief\.restaurantStatus\.summary(?!\s*\|\|)/
  );

  // Soft-seq tip adaptation: tip #1976 already owns StatusNotice whyItMatters,
  // approval titles, ApprovalsSection whyItMatters / recommendedAction /
  // card.title / approve-button a11y ASCII C, Home POS/Gmail
  // connection-failure StatusNotice titles, and pilot-readiness /
  // purchase-authority recovery chrome. Preserve those paths rather than
  // requiring the older alone-OK StatusNotice shape from draft #1137.
  assert.match(homeSource, /normalizeHomeStatusWhyItMatters\(/);
  assert.match(homeSource, /normalizeHomeStatusApprovalTitle\(/);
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
  // now soft-nulls the topRisk gate ahead of summary fallthrough.
  assert.match(homeSource, /normalizeHomeStatusTopRisk\(/);

  const identityCode = identitySource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(identityCode, /homeStatusWhyItMattersIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsWhyItMattersIdentity/);
  assert.doesNotMatch(identityCode, /homeStatusApprovalTitleIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsRecommendedActionIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsCardTitleIdentity/);
  assert.doesNotMatch(identityCode, /dailyBriefRecommendedActionEditIdentity/);
  assert.doesNotMatch(identityCode, /operationalFindingRecommendedActionIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);

  assert.equal(normalizeHomeStatusRestaurantSummary(summary), summary);
  assert.equal(normalizeHomeStatusRestaurantSummary(` ${summary} `), summary);
  assert.equal(
    normalizeHomeStatusRestaurantSummary(`Atención ${summary}`),
    `Atención ${summary}`
  );
});

test("Unicode padding invents via trim and is soft-nulled for Home StatusNotice summary", () => {
  const padded = `${em}${summary}${em}`;
  const nbspSummary = `${nbsp}${summary}${nbsp}`;
  const internalEm = `Attention${em}needed: 1 approval and 2 inventory watch items are open.`;
  const internalNbsp = `Attention${nbsp}needed: 1 approval and 2 inventory watch items are open.`;
  const multiline = `Attention needed:\n1 approval and 2 inventory watch items are open.`;

  // Inventing proof: Unicode trim would invent the clean summary string.
  assert.equal(padded.trim(), summary);
  assert.equal(nbspSummary.trim(), summary);
  assert.equal(Boolean(padded), true);
  assert.equal(Boolean(nbspSummary), true);

  // ASCII C prep refuses that inventing equality for em-space padding.
  assert.equal(canonicalHomeStatusRestaurantSummary(padded), padded);
  assert.equal(normalizeHomeStatusRestaurantSummary(padded), null);
  assert.equal(normalizeHomeStatusRestaurantSummary(padded) || "FALLBACK", "FALLBACK");

  // End NBSP folds to plain space then C-trims to the clean summary (durable
  // fold). Em-space end padding soft-nulls so display cannot invent equality.
  assert.equal(normalizeHomeStatusRestaurantSummary(nbspSummary), summary);

  // Internal Unicode spaces: em-space preserved; NBSP folded to plain space.
  assert.equal(normalizeHomeStatusRestaurantSummary(internalEm), internalEm);
  assert.equal(
    normalizeHomeStatusRestaurantSummary(internalNbsp),
    "Attention needed: 1 approval and 2 inventory watch items are open."
  );
  assert.equal(normalizeHomeStatusRestaurantSummary(multiline), multiline);
});

test("soft empty, controls, and non-strings fail closed for Home StatusNotice summary", () => {
  assert.equal(normalizeHomeStatusRestaurantSummary(undefined), null);
  assert.equal(normalizeHomeStatusRestaurantSummary(null), null);
  assert.equal(normalizeHomeStatusRestaurantSummary(""), null);
  assert.equal(normalizeHomeStatusRestaurantSummary("   "), null);
  assert.equal(normalizeHomeStatusRestaurantSummary(123 as unknown as string), null);
  assert.equal(normalizeHomeStatusRestaurantSummary(`\u0001${summary}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizeHomeStatusRestaurantSummary(`${summary}\t`), summary);
  assert.equal(normalizeHomeStatusRestaurantSummary(`${summary}\u0007`), null);
  assert.equal(normalizeHomeStatusRestaurantSummary(em), null);
  // Internal LF/TAB/CR remain allowed (operator_note multiline allowlist).
  assert.equal(
    normalizeHomeStatusRestaurantSummary(`Attention needed:\t1 approval open.`),
    `Attention needed:\t1 approval open.`
  );
});

test("Home StatusNotice bypass proof: empty and Unicode-only-space summary soft-null to statusKey", () => {
  // Prior tip path ended at raw summary with no statusKey fallback:
  // `approvalWhyItMatters || brief.restaurantStatus.summary`. Empty summary
  // still yielded blank StatusNotice message text; Unicode-only space is
  // truthy and likewise rendered blank-looking body copy. Soft-null restores
  // the intentional localized status-sentence fallback.
  const emptySummary: string | null | undefined = "";
  const unicodeOnlySummary: string | null | undefined = em;
  const whySoftNull: string | null = null;
  assert.equal(whySoftNull || emptySummary, "");
  assert.equal(whySoftNull || unicodeOnlySummary, em);
  assert.equal(Boolean(em), true);
  assert.equal(normalizeHomeStatusRestaurantSummary(""), null);
  assert.equal(normalizeHomeStatusRestaurantSummary(em), null);
  assert.equal(normalizeHomeStatusRestaurantSummary(nbsp), null);
  assert.equal(
    whySoftNull || normalizeHomeStatusRestaurantSummary("") || "STATUS_KEY",
    "STATUS_KEY"
  );
  assert.equal(
    whySoftNull || normalizeHomeStatusRestaurantSummary(em) || "STATUS_KEY",
    "STATUS_KEY"
  );
  assert.match(
    homeSource,
    /restaurantStatusSummary\s*\|\|\s*t\(statusKey\)/
  );
});

test("Home StatusNotice restaurant-status summary identity refuses Unicode inventing equality", () => {
  const padded = `${em}${summary}${em}`;
  assert.notEqual(canonicalHomeStatusRestaurantSummary(padded), padded.trim());
  assert.equal(normalizeHomeStatusRestaurantSummary(padded), null);
  assert.equal(normalizeHomeStatusRestaurantSummary(`\t${summary}\n`), summary);
});
