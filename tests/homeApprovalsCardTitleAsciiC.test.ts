import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiTrimHomeApprovalsCardTitle,
  canonicalizeHomeApprovalsCardTitle,
  normalizeHomeApprovalsCardTitle
} from "../services/domain/presentationHomeApprovalsCardTitleIdentity";

const identitySource = readFileSync(
  new URL("../services/domain/presentationHomeApprovalsCardTitleIdentity.ts", import.meta.url),
  "utf8"
);
const homeSource = readFileSync(new URL("../app/(tabs)/home.tsx", import.meta.url), "utf8");
const catalogSource = readFileSync(new URL("../i18n/catalog.ts", import.meta.url), "utf8");
const statusIdentityPath = new URL(
  "../services/domain/homeStatusApprovalTitleIdentity.ts",
  import.meta.url
);

const approvalTitle = "Approve chicken reorder";
const em = "\u2003";
const nbsp = "\u00a0";

test("MISE-005WO pins Home ApprovalsSection card.title to ASCII C", () => {
  assert.match(identitySource, /MISE-005WO/);
  assert.match(homeSource, /MISE-005WO/);

  assert.match(
    identitySource,
    /export function asciiTrimHomeApprovalsCardTitle\(value: string\) \{\s*return value\.replace\(\/\^\[ \\t\\n\\r\\f\\v\]\+/
  );

  assert.match(
    homeSource,
    /from "\.\.\/\.\.\/services\/domain\/presentationHomeApprovalsCardTitleIdentity"/
  );
  assert.match(homeSource, /normalizeHomeApprovalsCardTitle\(/);
  assert.match(
    homeSource,
    /normalizeHomeApprovalsCardTitle\(card\.title\)\s*\|\|\s*\n?\s*t\("home\.approvals\.cardTitle\.none"\)/
  );
  assert.match(
    homeSource,
    /<Text style=\{styles\.cardTitle\}>\{cardTitle\}<\/Text>/
  );
  assert.doesNotMatch(
    homeSource,
    /<Text style=\{styles\.cardTitle\}>\{card\.title\}<\/Text>/
  );

  assert.match(catalogSource, /"home\.approvals\.cardTitle\.none": "Needs approval"/);
  assert.match(catalogSource, /"home\.approvals\.cardTitle\.none": "Necesita aprobación"/);
  assert.match(catalogSource, /"home\.approvals\.cardTitle\.none": "需要批准"/);

  // Soft-seq tip adaptation: recommendedAction is now pinned by stacked
  // MISE-005YB; whyItMatters is pinned by stacked MISE-005YC.
  assert.match(homeSource, /normalizeHomeApprovalsRecommendedAction\(/);
  assert.match(
    homeSource,
    /recommendedAction\s*\|\|\s*t\("home\.approvals\.recommendedAction\.none"\)/
  );
  assert.doesNotMatch(
    homeSource,
    /<Text style=\{styles\.cardBody\}>\{card\.recommendedAction\}<\/Text>/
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
  // (#1011 soft-seq) is now present beside ApprovalsSection card.title.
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
  assert.doesNotMatch(identityCode, /homeStatusApprovalTitleIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeGreetingRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationSettingsGmailRestaurantNameIdentity/);
  assert.doesNotMatch(identityCode, /presentationHomeApprovalsApproveButtonTitleIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);

  // Tip preservation: stacked MISE-005ACA approve-button a11y path remains
  // beside the cardTitle display pin, and pilot-readiness / authority
  // recovery soft-contested tip chrome stays intact.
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

  assert.equal(normalizeHomeApprovalsCardTitle(approvalTitle), approvalTitle);
  assert.equal(normalizeHomeApprovalsCardTitle(` ${approvalTitle} `), approvalTitle);
  assert.equal(
    normalizeHomeApprovalsCardTitle(`Aprobar ${approvalTitle}`),
    `Aprobar ${approvalTitle}`
  );
});

test("Unicode padding invents via trim and is soft-nulled for Home ApprovalsSection card titles", () => {
  const padded = `${em}${approvalTitle}${em}`;
  const nbspTitle = `${nbsp}${approvalTitle}${nbsp}`;
  const internalEm = `Approve${em}chicken reorder`;
  const internalNbsp = `Approve${nbsp}chicken reorder`;

  // Inventing proof: Unicode trim would invent the clean approval title.
  assert.equal(padded.trim(), approvalTitle);
  assert.equal(nbspTitle.trim(), approvalTitle);
  assert.equal(Boolean(padded), true);
  assert.equal(Boolean(nbspTitle), true);

  // ASCII C prep refuses that inventing equality.
  assert.equal(asciiTrimHomeApprovalsCardTitle(padded), padded);
  assert.equal(canonicalizeHomeApprovalsCardTitle(padded), null);
  assert.equal(canonicalizeHomeApprovalsCardTitle(nbspTitle), null);
  assert.equal(normalizeHomeApprovalsCardTitle(padded), null);
  assert.equal(normalizeHomeApprovalsCardTitle(nbspTitle), null);
  assert.equal(normalizeHomeApprovalsCardTitle(padded) || "FALLBACK", "FALLBACK");

  // Internal Unicode spaces are not stripped; they remain durable content.
  assert.equal(canonicalizeHomeApprovalsCardTitle(internalEm), internalEm);
  assert.equal(normalizeHomeApprovalsCardTitle(internalNbsp), internalNbsp);
  assert.equal(normalizeHomeApprovalsCardTitle(internalEm), internalEm);
});

test("soft empty, controls, and non-strings fail closed for Home ApprovalsSection card titles", () => {
  assert.equal(normalizeHomeApprovalsCardTitle(undefined), null);
  assert.equal(normalizeHomeApprovalsCardTitle(null), null);
  assert.equal(normalizeHomeApprovalsCardTitle(""), null);
  assert.equal(normalizeHomeApprovalsCardTitle("   "), null);
  assert.equal(normalizeHomeApprovalsCardTitle(123 as unknown as string), null);
  assert.equal(normalizeHomeApprovalsCardTitle(`\u0001${approvalTitle}`), null);
  // Trailing ASCII tab is end-trimmed, not treated as an embedded control.
  assert.equal(normalizeHomeApprovalsCardTitle(`${approvalTitle}\t`), approvalTitle);
  assert.equal(normalizeHomeApprovalsCardTitle(`${approvalTitle}\u0007`), null);
  assert.equal(normalizeHomeApprovalsCardTitle(em), null);
});

test("Home ApprovalsSection bypass proof: empty and Unicode-only-space titles soft-null to localized none", () => {
  // Prior always-pass-title path still rendered blank-looking cardTitle Text.
  assert.equal(normalizeHomeApprovalsCardTitle(""), null);
  assert.equal(normalizeHomeApprovalsCardTitle(em), null);
  assert.equal(normalizeHomeApprovalsCardTitle(nbsp), null);
  assert.match(
    homeSource,
    /normalizeHomeApprovalsCardTitle\(card\.title\)\s*\|\|\s*\n?\s*t\("home\.approvals\.cardTitle\.none"\)/
  );
});

test("Home ApprovalsSection card-title identity refuses Unicode inventing equality", () => {
  const padded = `${em}${approvalTitle}${em}`;
  assert.notEqual(asciiTrimHomeApprovalsCardTitle(padded), padded.trim());
  assert.equal(normalizeHomeApprovalsCardTitle(padded), null);
  assert.equal(normalizeHomeApprovalsCardTitle(`\t${approvalTitle}\n`), approvalTitle);
});
