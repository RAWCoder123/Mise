import assert from "node:assert/strict";
import { test } from "node:test";

import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  catalogs,
  resolveSupportedLocale,
  translate
} from "../i18n/catalog.ts";
import {
  formatLocalizedCurrency,
  formatLocalizedCompactCurrency,
  formatLocalizedDate,
  formatLocalizedDueTime,
  formatLocalizedList,
  formatLocalizedNumber,
  formatLocalizedRelativeTime,
  parseLocalizedNumber
} from "../i18n/formatters.ts";

test("all supported locales expose the same typed message catalog", () => {
  const englishKeys = Object.keys(catalogs.en).sort();
  assert.deepEqual(SUPPORTED_LOCALES, ["en", "es", "zh-Hans"]);

  for (const locale of SUPPORTED_LOCALES) {
    assert.deepEqual(Object.keys(catalogs[locale]).sort(), englishKeys);
    assert.ok(Object.values(catalogs[locale]).every((message) => message.length > 0));
  }
});

test("locale resolution supports regional English, Spanish, and Simplified Chinese tags", () => {
  assert.equal(resolveSupportedLocale("en-GB"), "en");
  assert.equal(resolveSupportedLocale("es_MX"), "es");
  assert.equal(resolveSupportedLocale("zh-CN"), "zh-Hans");
  assert.equal(resolveSupportedLocale("zh-Hans-SG"), "zh-Hans");
  assert.equal(resolveSupportedLocale("zh-Hant-TW"), DEFAULT_LOCALE);
  assert.equal(resolveSupportedLocale("fr-FR"), DEFAULT_LOCALE);
});

test("translations interpolate values without changing restaurant-entered content", () => {
  assert.equal(translate("en", "settings.language.savedAnnouncement", { language: "Español" }), "Language updated to Español.");
  assert.equal(translate("es", "relative.dueIn", { duration: "2 horas" }), "Vence en 2 horas");
  assert.equal(translate("zh-Hans", "relative.dueIn", { duration: "2小时" }), "2小时后到期");
});

test("number, currency, and date helpers honor locale and restaurant settings", () => {
  assert.equal(formatLocalizedNumber("en", 1234.5), "1,234.5");
  assert.equal(formatLocalizedNumber("es", 1234.5), "1234,5");
  assert.equal(parseLocalizedNumber("es", "1.234,5"), 1234.5);
  assert.equal(parseLocalizedNumber("en", "1,234.5"), 1234.5);
  assert.equal(parseLocalizedNumber("zh-Hans", "12.5"), 12.5);
  assert.equal(parseLocalizedNumber("es", "12,3,4"), null);
  assert.equal(formatLocalizedList("en", ["Monday", "Thursday"]), "Monday and Thursday");
  assert.equal(formatLocalizedList("es", ["lunes", "jueves"]), "lunes y jueves");
  assert.match(formatLocalizedCurrency("en", 12.5, "USD"), /\$12\.50/);
  assert.match(formatLocalizedCurrency("es", 12.5, "EUR"), /12,50\s ?€/);
  // Invalid / Unicode-padded currencies must not invent USD pricing.
  assert.equal(formatLocalizedCurrency("en", 12.5, "\u2003EUR\u2003"), "—");
  assert.equal(formatLocalizedCurrency("en", 12.5, "NotACurrency"), "—");
  assert.equal(formatLocalizedCurrency("en", 12.5, ""), "—");
  assert.equal(formatLocalizedCompactCurrency("en", 7898, "USD"), "$7.9K");
  assert.equal(formatLocalizedCompactCurrency("zh-Hans", 7898, "USD"), "$7.9千");
  assert.equal(formatLocalizedCompactCurrency("en", 7898, "\u2003EUR\u2003"), "—");
  assert.equal(
    formatLocalizedDate("en", "2026-07-20T01:00:00.000Z", {
      month: "short",
      day: "numeric",
      timeZone: "America/New_York"
    }),
    "Jul 19"
  );
  // Invalid / Unicode-padded IANA names must not invent a runtime-local calendar day.
  // At 2026-07-20T01:00:00.000Z, America/New_York is still Jul 19; stripping the
  // timezone on a UTC host previously invented Jul 20.
  assert.equal(
    formatLocalizedDate("en", "2026-07-20T01:00:00.000Z", {
      month: "short",
      day: "numeric",
      timeZone: "\u2003America/New_York\u2003"
    }),
    "—"
  );
  assert.equal(
    formatLocalizedDate("en", "2026-07-20T01:00:00.000Z", {
      month: "short",
      day: "numeric",
      timeZone: "Not/A_Real_Zone"
    }),
    "—"
  );
  assert.equal(formatLocalizedDate("en", "not-a-date"), "—");
});

test("relative and operational due-time helpers are deterministic and localized", () => {
  const now = "2026-07-19T12:00:00.000Z";
  assert.equal(formatLocalizedRelativeTime("en", now, { now }), "now");
  assert.equal(formatLocalizedRelativeTime("en", "2026-07-19T14:00:00.000Z", { now }), "in 2 hours");
  assert.equal(formatLocalizedDueTime("en", "2026-07-19T14:00:00.000Z", { now }), "Due in 2 hours");
  assert.equal(formatLocalizedDueTime("es", "2026-07-19T14:00:00.000Z", { now }), "Vence en 2 horas");
  assert.equal(formatLocalizedDueTime("zh-Hans", "2026-07-19T14:00:00.000Z", { now }), "2小时后到期");
  assert.equal(formatLocalizedDueTime("en", "2026-07-19T10:00:00.000Z", { now }), "Overdue by 2 hours");
  assert.equal(
    formatLocalizedDueTime("en", "2026-07-20T13:00:00.000Z", {
      now,
      timeZone: "America/New_York"
    }),
    "Tomorrow"
  );
});

test("due-time calendar labels fail closed on invalid restaurant timezones", () => {
  // Near the Pacific day boundary: valid LA is still July 18 locally, so a July 19
  // local due date is Tomorrow. Unicode-padded IANA used to throw through Intl and
  // invent Today from the UTC calendar day.
  const now = "2026-07-19T02:00:00.000Z";
  const target = "2026-07-19T20:00:00.000Z";

  assert.equal(
    formatLocalizedDueTime("en", target, {
      now,
      timeZone: "America/Los_Angeles"
    }),
    "Tomorrow"
  );
  assert.equal(
    formatLocalizedDueTime("en", target, {
      now,
      timeZone: "\u2003America/Los_Angeles\u2003"
    }),
    "—"
  );
  assert.equal(
    formatLocalizedDueTime("es", target, {
      now,
      timeZone: "Not/A_Zone"
    }),
    "—"
  );
  assert.equal(
    formatLocalizedDueTime("zh-Hans", target, {
      now,
      timeZone: ""
    }),
    "—"
  );
});
