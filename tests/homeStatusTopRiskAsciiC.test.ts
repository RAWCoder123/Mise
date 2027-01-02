import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  canonicalHomeStatusTopRisk,
  normalizeHomeStatusTopRisk
} from "../services/domain/homeStatusTopRiskIdentity";

const identitySource = readFileSync(
  new URL("../services/domain/homeStatusTopRiskIdentity.ts", import.meta.url),
  "utf8"
);
const homeSource = readFileSync(new URL("../app/(tabs)/home.tsx", import.meta.url), "utf8");

const topRisk = "Chicken breast is projected to stock out before dinner.";
const em = "\u2003";
const nbsp = "\u00a0";

test("MISE-005YF pins Home StatusNotice restaurantStatus.topRisk to ASCII C", () => {
  assert.match(identitySource, /MISE-005YF/);
  assert.match(homeSource, /MISE-005YF/);

  assert.match(
    identitySource,
    /export function canonicalHomeStatusTopRisk\(value: string\) \{\s*return value\s*\.replace\(\/\\u00a0\/g, " "\)/
  );

  assert.match(
    homeSource,
    /from "\.\.\/\.\.\/services\/domain\/homeStatusTopRiskIdentity"/
  );
  assert.match(homeSource, /normalizeHomeStatusTopRisk\(/);
  assert.match(
    homeSource,
    /topRisk\s*\?\s*t\(statusKey\)\s*:\s*approvalWhyItMatters\s*\|\|\s*restaurantStatusSummary\s*\|\|\s*t\(statusKey\)/
  );
  assert.doesNotMatch(homeSource, /brief\.restaurantStatus\.topRisk\?\.trim\(\)/);

  // Soft-seq tip adaptation: tip #1977 already owns StatusNotice summary /
  // whyItMatters / approval titles, ApprovalsSection whyItMatters /
  // recommendedAction / card.title / approve-button a11y ASCII C, Home
  // POS/Gmail connection-failure StatusNotice titles, and pilot-readiness /
  // purchase-authority recovery chrome. Preserve those paths rather than
  // requiring the older alone-OK StatusNotice shape from draft #1138.
  assert.match(homeSource, /normalizeHomeStatusRestaurantSummary\(/);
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

  const identityCode = identitySource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(identityCode, /homeStatusRestaurantSummaryIdentity/);
  assert.doesNotMatch(identityCode, /homeStatusWhyItMattersIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsWhyItMattersIdentity/);
  assert.doesNotMatch(identityCode, /homeStatusApprovalTitleIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsRecommendedActionIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsCardTitleIdentity/);
  assert.doesNotMatch(identityCode, /dailyBriefRecommendedActionEditIdentity/);
  assert.doesNotMatch(identityCode, /operationalFindingRecommendedActionIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);

  assert.equal(normalizeHomeStatusTopRisk(topRisk), topRisk);
  assert.equal(normalizeHomeStatusTopRisk(` ${topRisk} `), topRisk);
  assert.equal(
    normalizeHomeStatusTopRisk(`Atención ${topRisk}`),
    `Atención ${topRisk}`
  );
});

test("Unicode padding invents via trim and is soft-nulled for Home StatusNotice topRisk gate", () => {
  const padded = `${em}${topRisk}${em}`;
  const nbspRisk = `${nbsp}${topRisk}${nbsp}`;
  const internalEm = `Chicken${em}breast is projected to stock out before dinner.`;
  const internalNbsp = `Chicken${nbsp}breast is projected to stock out before dinner.`;
  const multiline = `Chicken breast is projected to stock out\nbefore dinner.`;

  // Inventing proof: Unicode trim would invent the clean topRisk string / gate.
  assert.equal(padded.trim(), topRisk);
  assert.equal(nbspRisk.trim(), topRisk);
  assert.equal(Boolean(padded), true);
  assert.equal(Boolean(nbspRisk), true);
  assert.equal(Boolean(padded.trim()), true);

  // ASCII C prep refuses that inventing equality for em-space padding.
  assert.equal(canonicalHomeStatusTopRisk(padded), padded);
  assert.equal(normalizeHomeStatusTopRisk(padded), null);
  assert.equal(normalizeHomeStatusTopRisk(padded) ? "STATUS_KEY" : "FALLTHROUGH", "FALLTHROUGH");

  // End NBSP folds to plain space then C-trims to the clean topRisk (durable
  // fold). Em-space end padding soft-nulls so the gate cannot invent equality.
  assert.equal(normalizeHomeStatusTopRisk(nbspRisk), topRisk);
  assert.equal(normalizeHomeStatusTopRisk(nbspRisk) ? "STATUS_KEY" : "FALLTHROUGH", "STATUS_KEY");

  // Internal Unicode spaces: em-space preserved; NBSP folded to plain space.
  assert.equal(normalizeHomeStatusTopRisk(internalEm), internalEm);
  assert.equal(
    normalizeHomeStatusTopRisk(internalNbsp),
    "Chicken breast is projected to stock out before dinner."
  );
  assert.equal(normalizeHomeStatusTopRisk(multiline), multiline);
});

test("soft empty, controls, and non-strings fail closed for Home StatusNotice topRisk", () => {
  assert.equal(normalizeHomeStatusTopRisk(undefined), null);
  assert.equal(normalizeHomeStatusTopRisk(null), null);
  assert.equal(normalizeHomeStatusTopRisk(""), null);
  assert.equal(normalizeHomeStatusTopRisk("   "), null);
  assert.equal(normalizeHomeStatusTopRisk(123 as unknown as string), null);
  assert.equal(normalizeHomeStatusTopRisk(`\u0001${topRisk}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizeHomeStatusTopRisk(`${topRisk}\t`), topRisk);
  assert.equal(normalizeHomeStatusTopRisk(`${topRisk}\u0007`), null);
  assert.equal(normalizeHomeStatusTopRisk(em), null);
  // Internal LF/TAB/CR remain allowed (operator_note multiline allowlist).
  assert.equal(
    normalizeHomeStatusTopRisk(`Chicken breast:\tprojected stockout.`),
    `Chicken breast:\tprojected stockout.`
  );
});

test("Home StatusNotice bypass proof: empty and Unicode-only-space topRisk soft-null to fallthrough", () => {
  // Prior `.trim()` gate: empty string is already falsy after optional chaining,
  // but Unicode-only space is non-nullish (`Boolean("\u2003") === true`) and
  // would force t(statusKey) if the gate used raw truthiness without soft-null.
  // Soft-null restores the intentional why-it-matters / summary fallthrough.
  const emptyRisk: string | null | undefined = "";
  const unicodeOnlyRisk: string | null | undefined = em;
  assert.equal(Boolean(emptyRisk?.trim()), false);
  assert.equal(Boolean(unicodeOnlyRisk), true);
  assert.equal(Boolean(unicodeOnlyRisk?.trim()), false);
  assert.equal(normalizeHomeStatusTopRisk(""), null);
  assert.equal(normalizeHomeStatusTopRisk(em), null);
  assert.equal(normalizeHomeStatusTopRisk(nbsp), null);
  assert.equal(normalizeHomeStatusTopRisk("") ? "STATUS_KEY" : "FALLTHROUGH", "FALLTHROUGH");
  assert.equal(normalizeHomeStatusTopRisk(em) ? "STATUS_KEY" : "FALLTHROUGH", "FALLTHROUGH");
  assert.match(
    homeSource,
    /topRisk\s*\?\s*t\(statusKey\)\s*:\s*approvalWhyItMatters\s*\|\|\s*restaurantStatusSummary\s*\|\|\s*t\(statusKey\)/
  );
});

test("Home StatusNotice topRisk identity refuses Unicode inventing equality", () => {
  const padded = `${em}${topRisk}${em}`;
  assert.notEqual(canonicalHomeStatusTopRisk(padded), padded.trim());
  assert.equal(normalizeHomeStatusTopRisk(padded), null);
  assert.equal(normalizeHomeStatusTopRisk(`\t${topRisk}\n`), topRisk);
});
