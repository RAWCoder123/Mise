import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

import {
  asciiTrimGmailSenderEmail,
  canonicalizeGmailSenderEmail,
  normalizeGmailSenderEmail
} from "../services/domain/presentationGmailSenderEmailIdentity";

const identitySource = readFileSync(
  new URL("../services/domain/presentationGmailSenderEmailIdentity.ts", import.meta.url),
  "utf8"
);
const gmailUiSource = readFileSync(
  new URL("../app/settings/gmail.tsx", import.meta.url),
  "utf8"
);
const ordersSource = readFileSync(new URL("../app/(tabs)/orders.tsx", import.meta.url), "utf8");
const suppliersUiSource = readFileSync(
  new URL("../app/settings/suppliers.tsx", import.meta.url),
  "utf8"
);
const autonomySource = readFileSync(new URL("../app/settings/autonomy.tsx", import.meta.url), "utf8");
const homeSource = readFileSync(new URL("../app/(tabs)/home.tsx", import.meta.url), "utf8");
const dailyReportSource = readFileSync(new URL("../app/more/daily-report.tsx", import.meta.url), "utf8");
const catalogSource = readFileSync(new URL("../i18n/catalog.ts", import.meta.url), "utf8");
const memorySource = readFileSync(new URL("../app/more/restaurant-memory.tsx", import.meta.url), "utf8");
const activitySource = readFileSync(new URL("../app/more/activity.tsx", import.meta.url), "utf8");

const senderMailbox = "orders@harbor.kitchen";
const accentedMailbox = "órdenes@café.example";
const FALLBACK = "Not connected";

test("MISE-005VK pins Settings/Gmail sender_email display to ASCII C", () => {
  assert.match(identitySource, /MISE-005VK/);
  assert.match(gmailUiSource, /MISE-005VK/);

  assert.match(
    identitySource,
    /export function asciiTrimGmailSenderEmail\(value: string\) \{\s*return value\.replace\(\/\^\[ \\t\\n\\r\\f\\v\]\+/
  );
  assert.ok(identitySource.includes("/[\\u0000-\\u001f\\u007f]/"));
  // Mailbox tips preserve NBSP — do not fold into plain space.
  assert.ok(!identitySource.includes('.replace(/\\u00a0/g, " ")'));
  const trimFn = identitySource.slice(
    identitySource.indexOf("export function asciiTrimGmailSenderEmail("),
    identitySource.indexOf("function hasControlCharacters(")
  );
  assert.doesNotMatch(trimFn, /\.trim\(\)/);
  assert.doesNotMatch(trimFn, /\\s/);
  assert.doesNotMatch(trimFn, /\.toLowerCase\(\)/);

  assert.match(
    gmailUiSource,
    /from "\.\.\/\.\.\/services\/domain\/presentationGmailSenderEmailIdentity"/
  );
  assert.match(
    gmailUiSource,
    /normalizeGmailSenderEmail\(visibleConnection\?\.sender_email\)\s*\|\|\s*\n?\s*t\("settings\.gmail\.status\.notConnected"\)/
  );
  assert.doesNotMatch(
    gmailUiSource,
    /visibleConnection\?\.sender_email \?\? t\("settings\.gmail\.status\.notConnected"\)/
  );

  // Soft-seq preserves tip hub-unavailable / return-verification chrome on the
  // shared Settings/Gmail screen rather than alone-OK draft #1019's simpler
  // ConnectionDetail inline `??` row from main.
  assert.match(gmailUiSource, /hubUnavailable\s*\?\s*t\("settings\.gmail\.detail\.unavailable"\)/);
  assert.match(gmailUiSource, /hubReady\s*\?\s*connection\s*:\s*null/);
  assert.match(gmailUiSource, /resolveGmailReturnVerification\(/);
  assert.match(gmailUiSource, /presentGmailNotice\(/);
  assert.match(gmailUiSource, /presentRestaurantScopedHubActionsEditable\(/);

  // Leave sibling tips / modules alone.
  assert.doesNotMatch(identitySource, /from ["'].*ordersDetailEmailReviewHeaderIdentity/);
  assert.doesNotMatch(identitySource, /from ["'].*presentationSettingsAccountEmailLabelIdentity/);
  assert.doesNotMatch(identitySource, /from ["'].*presentationWasteItemNameIdentity/);
  assert.doesNotMatch(identitySource, /from ["'].*outreachWebhookFromEmailIdentity/);
  assert.doesNotMatch(identitySource, /from ["'].*presentationOrdersGmailSenderIdentity/);
  assert.doesNotMatch(identitySource, /from ["'].*presentationSuppliersSettingsRecipientEmailIdentity/);
  assert.doesNotMatch(identitySource, /from ["'].*presentationAutonomySubtitleRestaurantNameIdentity/);
  assert.doesNotMatch(identitySource, /^import /m);
  assert.doesNotMatch(
    gmailUiSource,
    /from ["'].*presentationOrdersGmailSenderIdentity/
  );
  assert.doesNotMatch(gmailUiSource, /orders\.gmail\.connected\.fallbackSender/);
  assert.doesNotMatch(gmailUiSource, /normalizeSuppliersSettingsRecipientEmail/);
  assert.doesNotMatch(gmailUiSource, /normalizeAutonomySubtitleRestaurantName/);

  // Leave Orders gmail connected-body sender alone (still ?? fallbackSender).
  assert.match(
    ordersSource,
    /sender: visibleEmailConnection\?\.sender_email \?\? t\("orders\.gmail\.connected\.fallbackSender"\)/
  );
  assert.doesNotMatch(ordersSource, /normalizeGmailSenderEmail/);

  // Soft-seq tip adaptation: tip already owns Settings suppliers
  // entry.supplierName / recipient-email, Autonomy subtitle / rule supplierName,
  // Daily Report supplier / sales top / signal.line, Home greeting /
  // Approvals card.title, Restaurant Memory subtitle restaurant.name, and
  // Activity History subtitle restaurant.name ASCII-C pins. Preserve those tip
  // paths rather than requiring older alone-OK raw pass-throughs from draft
  // #1019. Leave contested supplier draft line labels alone.
  assert.match(
    suppliersUiSource,
    /normalizeSettingsSuppliersEntrySupplierName\(entry\.supplierName\)\s*\|\|\s*t\("settings\.suppliers\.supplierName\.none"\)/
  );
  assert.match(suppliersUiSource, /normalizeSuppliersSettingsRecipientEmail\(entry\.email\)/);
  assert.doesNotMatch(suppliersUiSource, /normalizeGmailSenderEmail/);
  assert.doesNotMatch(
    suppliersUiSource,
    /from ["'].*presentationGmailSenderEmailIdentity/
  );
  assert.match(
    autonomySource,
    /normalizeAutonomyRuleSupplierName\(rule\.supplierName\)\s*\|\|\s*\n?\s*t\("autonomy\.field\.supplier\.none"\)/
  );
  assert.match(autonomySource, /normalizeAutonomySubtitleRestaurantName\(/);
  assert.match(
    autonomySource,
    /restaurant && autonomySubtitleRestaurantName\s*\?\s*t\("autonomy\.subtitle"/
  );
  assert.doesNotMatch(autonomySource, /normalizeGmailSenderEmail/);
  assert.match(catalogSource, /"autonomy\.field\.supplier\.none": "—"/);
  assert.match(dailyReportSource, /normalizeDailyReportSupplierName\(/);
  assert.match(dailyReportSource, /normalizeDailyReportSalesTopItemName\(/);
  assert.match(dailyReportSource, /normalizeDailyReportSignalLine\(/);
  assert.doesNotMatch(dailyReportSource, /normalizeGmailSenderEmail/);
  assert.match(homeSource, /normalizeHomeGreetingRestaurantName\(/);
  assert.match(
    homeSource,
    /normalizeHomeApprovalsCardTitle\(card\.title\)\s*\|\|\s*\n?\s*t\("home\.approvals\.cardTitle\.none"\)/
  );
  assert.match(homeSource, /resolvePurchaseAuthorityBlockerRecovery\(/);
  assert.match(homeSource, /home\.alert\.gmailSync\.title/);
  assert.doesNotMatch(homeSource, /normalizeGmailSenderEmail/);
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
  assert.doesNotMatch(gmailUiSource, /normalizeMemorySubtitleRestaurantName/);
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
  assert.doesNotMatch(gmailUiSource, /normalizeActivitySubtitleRestaurantName/);
  assert.doesNotMatch(gmailUiSource, /normalizeOrdersDetailTitleSupplierName/);
  assert.doesNotMatch(gmailUiSource, /presentationSupplierDraftLineIdentity/);
  assert.doesNotMatch(gmailUiSource, /orderPresentationLineIdentity/);
});

test("ASCII C sender prep keeps ordinary Settings/Gmail sender_email display stable", () => {
  assert.equal(asciiTrimGmailSenderEmail(`  ${senderMailbox}  `), senderMailbox);
  assert.equal(asciiTrimGmailSenderEmail(`\t${senderMailbox}\n`), senderMailbox);
  assert.equal(canonicalizeGmailSenderEmail(`  ${senderMailbox}  `), senderMailbox);
  assert.equal(normalizeGmailSenderEmail(`  ${senderMailbox}  `), senderMailbox);
  assert.equal(normalizeGmailSenderEmail(accentedMailbox), accentedMailbox);
});

test("Unicode-only space and empty string bypass notConnected via ?? until ASCII C soft-null restores it", () => {
  const emOnly = "\u2003";
  const nbspOnly = "\u00a0";
  const paddedSpaces = "   ";
  const empty = "";

  // Prior `??` bypass proofs (weaker than `||`, but still skips notConnected).
  assert.equal(emOnly ?? FALLBACK, emOnly);
  assert.notEqual(emOnly ?? FALLBACK, FALLBACK);
  assert.equal(empty ?? FALLBACK, empty);
  assert.notEqual(empty ?? FALLBACK, FALLBACK);

  assert.equal(normalizeGmailSenderEmail(emOnly), null);
  assert.equal(normalizeGmailSenderEmail(emOnly) || FALLBACK, FALLBACK);
  assert.equal(normalizeGmailSenderEmail(nbspOnly), null);
  assert.equal(normalizeGmailSenderEmail(paddedSpaces), null);
  assert.equal(normalizeGmailSenderEmail(empty), null);
  assert.equal(normalizeGmailSenderEmail(null), null);
  assert.equal(normalizeGmailSenderEmail(undefined), null);
  assert.equal(normalizeGmailSenderEmail(null) || FALLBACK, FALLBACK);
});

test("NBSP/em-space padding cannot invent clean Settings/Gmail sender_email display", () => {
  const emSender = `\u2003${senderMailbox}\u2003`;
  const nbspSender = `\u00a0${senderMailbox}\u00a0`;

  // Inventing proof on Unicode trim.
  assert.equal(emSender.trim(), senderMailbox);
  assert.equal(nbspSender.trim(), senderMailbox);

  // Mailbox tips preserve NBSP: ASCII trim leaves Unicode padding alone.
  assert.equal(asciiTrimGmailSenderEmail(emSender), emSender);
  assert.equal(asciiTrimGmailSenderEmail(nbspSender), nbspSender);

  // Soft-null refuses to invent clean sender mailbox display.
  assert.equal(canonicalizeGmailSenderEmail(emSender), null);
  assert.equal(canonicalizeGmailSenderEmail(nbspSender), null);
  assert.equal(normalizeGmailSenderEmail(emSender), null);
  assert.equal(normalizeGmailSenderEmail(nbspSender), null);
  assert.equal(normalizeGmailSenderEmail(emSender) || FALLBACK, FALLBACK);
});

test("Unsafe single-line controls soft-null for Settings/Gmail sender_email display", () => {
  assert.equal(normalizeGmailSenderEmail(`${senderMailbox}\u0000`), null);
  assert.equal(normalizeGmailSenderEmail(`\u0007${senderMailbox}`), null);
  assert.equal(normalizeGmailSenderEmail(`${senderMailbox}\u007f`), null);
  // Single-line mailboxes reject embedded LF/CR (unlike multiline body tips).
  assert.equal(normalizeGmailSenderEmail(`${senderMailbox}\nnext`), null);
  assert.equal(normalizeGmailSenderEmail(`${senderMailbox}\rmore`), null);
  // Trailing ASCII whitespace still trims clean.
  assert.equal(normalizeGmailSenderEmail(`${senderMailbox}\t`), senderMailbox);
  assert.equal(normalizeGmailSenderEmail("orders@harbor.kitchen"), senderMailbox);
});
