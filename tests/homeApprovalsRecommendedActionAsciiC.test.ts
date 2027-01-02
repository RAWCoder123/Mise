import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  canonicalHomeApprovalsRecommendedAction,
  normalizeHomeApprovalsRecommendedAction
} from "../services/domain/presentationHomeApprovalsRecommendedActionIdentity";

const identitySource = readFileSync(
  new URL("../services/domain/presentationHomeApprovalsRecommendedActionIdentity.ts", import.meta.url),
  "utf8"
);
const homeSource = readFileSync(new URL("../app/(tabs)/home.tsx", import.meta.url), "utf8");
const catalogSource = readFileSync(new URL("../i18n/catalog.ts", import.meta.url), "utf8");
const statusIdentityPath = new URL(
  "../services/domain/homeStatusApprovalTitleIdentity.ts",
  import.meta.url
);

const recommendedAction = "Order 12 lb from Fresh Produce Co.";
const em = "\u2003";
const nbsp = "\u00a0";

test("MISE-005YB pins Home ApprovalsSection card.recommendedAction to ASCII C", () => {
  assert.match(identitySource, /MISE-005YB/);
  assert.match(homeSource, /MISE-005YB/);

  assert.match(
    identitySource,
    /export function canonicalHomeApprovalsRecommendedAction\(value: string\) \{\s*return value\s*\.replace\(\/\\u00a0\/g, " "\)/
  );

  assert.match(
    homeSource,
    /from "\.\.\/\.\.\/services\/domain\/presentationHomeApprovalsRecommendedActionIdentity"/
  );
  assert.match(homeSource, /normalizeHomeApprovalsRecommendedAction\(/);
  assert.match(
    homeSource,
    /recommendedAction\s*\|\|\s*t\("home\.approvals\.recommendedAction\.none"\)/
  );
  assert.doesNotMatch(
    homeSource,
    /<Text style=\{styles\.cardBody\}>\{card\.recommendedAction\}<\/Text>/
  );

  assert.match(
    catalogSource,
    /"home\.approvals\.recommendedAction\.none": "Review the recommended action"/
  );
  assert.match(
    catalogSource,
    /"home\.approvals\.recommendedAction\.none": "Revisa la acción recomendada"/
  );
  assert.match(catalogSource, /"home\.approvals\.recommendedAction\.none": "查看建议操作"/);

  // Soft-seq tip adaptation: tip #1972 already owns card.title ASCII C, so
  // preserve that path rather than requiring raw {card.title}. Soft-seq tip
  // #1974 owns whyItMatters ASCII C beside recommendedAction.
  assert.match(homeSource, /normalizeHomeApprovalsCardTitle\(/);
  assert.match(
    homeSource,
    /normalizeHomeApprovalsCardTitle\(card\.title\)\s*\|\|\s*\n?\s*t\("home\.approvals\.cardTitle\.none"\)/
  );
  assert.match(homeSource, /normalizeHomeApprovalsWhyItMatters\(/);
  assert.match(
    homeSource,
    /whyItMatters\s*\|\|\s*t\("home\.approvals\.whyItMatters\.none"\)/
  );

  // Soft-seq tip adaptation: stacked Home greeting restaurant.name ASCII C
  // (#1044 soft-seq) now soft-nulls the greeting subtext path.
  assert.match(homeSource, /normalizeHomeGreetingRestaurantName\(/);
  assert.match(homeSource, /t\("home\.greeting\.subtext\.none"\)/);

  // Soft-seq tip adaptation: stacked StatusNotice approval-title ASCII C
  // (#1011 soft-seq) is now present beside ApprovalsSection recommendedAction.
  assert.match(homeSource, /normalizeHomeStatusApprovalTitle\(/);
  assert.equal(
    (() => {
      try {
        readFileSync(statusIdentityPath, "utf8");
        return "present";
      } catch {
        return "absent";
      }
    })(),
    "present"
  );

  const identityCode = identitySource.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsCardTitleIdentity/);
  assert.doesNotMatch(identityCode, /homeStatusApprovalTitleIdentity/);
  assert.doesNotMatch(identityCode, /dailyBriefRecommendedActionEditIdentity/);
  assert.doesNotMatch(identityCode, /operationalFindingRecommendedActionIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsWhyItMattersIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);

  // Tip preservation: stacked MISE-005ACA approve-button a11y + MISE-005WO
  // card.title display pin remain beside the recommendedAction pin, and
  // pilot-readiness / authority recovery soft-contested tip chrome stays intact.
  assert.match(homeSource, /normalizeHomeApprovalsApproveButtonTitle\(/);
  assert.match(
    homeSource,
    /const canOneTap = Boolean\(card\.recommendationId\) && canOneTapRecommend;/
  );
  assert.match(
    homeSource,
    /const reviewSetup = Boolean\(card\.recommendationId\) && !canOneTapRecommend;/
  );
  assert.match(homeSource, /resolvePurchaseAuthorityBlockerRecovery\(/);
  assert.match(homeSource, /t\("home\.approvals\.readinessBlockedHint"\)/);
  assert.match(
    homeSource,
    /accessibilityState=\{\{\s*disabled: Boolean\(approvingId\) \|\| \(canOneTap && approvalBlocked\)\s*\}\}/
  );

  assert.equal(normalizeHomeApprovalsRecommendedAction(recommendedAction), recommendedAction);
  assert.equal(
    normalizeHomeApprovalsRecommendedAction(` ${recommendedAction} `),
    recommendedAction
  );
  assert.equal(
    normalizeHomeApprovalsRecommendedAction(`Pedir ${recommendedAction}`),
    `Pedir ${recommendedAction}`
  );
});

test("Unicode padding invents via trim and is soft-nulled for Home ApprovalsSection recommended actions", () => {
  const padded = `${em}${recommendedAction}${em}`;
  const nbspAction = `${nbsp}${recommendedAction}${nbsp}`;
  const internalEm = `Order${em}12 lb from Fresh Produce Co.`;
  const internalNbsp = `Order${nbsp}12 lb from Fresh Produce Co.`;
  const multiline = `Order 12 lb\nfrom Fresh Produce Co.`;

  // Inventing proof: Unicode trim would invent the clean recommended action.
  assert.equal(padded.trim(), recommendedAction);
  assert.equal(nbspAction.trim(), recommendedAction);
  assert.equal(Boolean(padded), true);
  assert.equal(Boolean(nbspAction), true);

  // ASCII C prep refuses that inventing equality for em-space padding.
  assert.equal(canonicalHomeApprovalsRecommendedAction(padded), padded);
  assert.equal(normalizeHomeApprovalsRecommendedAction(padded), null);
  assert.equal(normalizeHomeApprovalsRecommendedAction(padded) || "FALLBACK", "FALLBACK");

  // End NBSP folds to plain space then C-trims to the clean action (durable
  // fold). Em-space end padding soft-nulls so display cannot invent equality.
  assert.equal(normalizeHomeApprovalsRecommendedAction(nbspAction), recommendedAction);

  // Internal Unicode spaces: em-space preserved; NBSP folded to plain space.
  assert.equal(normalizeHomeApprovalsRecommendedAction(internalEm), internalEm);
  assert.equal(
    normalizeHomeApprovalsRecommendedAction(internalNbsp),
    "Order 12 lb from Fresh Produce Co."
  );
  assert.equal(normalizeHomeApprovalsRecommendedAction(multiline), multiline);
});

test("soft empty, controls, and non-strings fail closed for Home ApprovalsSection recommended actions", () => {
  assert.equal(normalizeHomeApprovalsRecommendedAction(undefined), null);
  assert.equal(normalizeHomeApprovalsRecommendedAction(null), null);
  assert.equal(normalizeHomeApprovalsRecommendedAction(""), null);
  assert.equal(normalizeHomeApprovalsRecommendedAction("   "), null);
  assert.equal(normalizeHomeApprovalsRecommendedAction(123 as unknown as string), null);
  assert.equal(normalizeHomeApprovalsRecommendedAction(`\u0001${recommendedAction}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(
    normalizeHomeApprovalsRecommendedAction(`${recommendedAction}\t`),
    recommendedAction
  );
  assert.equal(normalizeHomeApprovalsRecommendedAction(`${recommendedAction}\u0007`), null);
  assert.equal(normalizeHomeApprovalsRecommendedAction(em), null);
  // Internal LF/TAB/CR remain allowed (operator_note multiline allowlist).
  assert.equal(
    normalizeHomeApprovalsRecommendedAction(`Order 12 lb\tfrom Fresh Produce Co.`),
    `Order 12 lb\tfrom Fresh Produce Co.`
  );
});

test("Home ApprovalsSection bypass proof: empty and Unicode-only-space recommended actions soft-null to localized none", () => {
  // Prior always-pass-recommendedAction path still rendered blank-looking cardBody Text.
  assert.equal(normalizeHomeApprovalsRecommendedAction(""), null);
  assert.equal(normalizeHomeApprovalsRecommendedAction(em), null);
  assert.equal(normalizeHomeApprovalsRecommendedAction(nbsp), null);
  assert.match(
    homeSource,
    /recommendedAction\s*\|\|\s*t\("home\.approvals\.recommendedAction\.none"\)/
  );
});

test("Home ApprovalsSection recommended-action identity refuses Unicode inventing equality", () => {
  const padded = `${em}${recommendedAction}${em}`;
  assert.notEqual(canonicalHomeApprovalsRecommendedAction(padded), padded.trim());
  assert.equal(normalizeHomeApprovalsRecommendedAction(padded), null);
  assert.equal(
    normalizeHomeApprovalsRecommendedAction(`\t${recommendedAction}\n`),
    recommendedAction
  );
});
