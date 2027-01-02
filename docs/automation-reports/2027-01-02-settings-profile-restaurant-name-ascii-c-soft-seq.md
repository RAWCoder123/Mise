# Soft-seq: Settings profile restaurant.name ASCII C

Date: 2027-01-02

## Summary

Soft-seq ready cut of alone-OK draft **#1021** (MISE-005VM) onto tip **#2007**
`@ e7b8e18e`. Soft-null empty / Unicode-padded / control-bearing
`restaurant.name` values before the Settings hub restaurant OperationalRow
title, falling through to localized `settings.profile.noRestaurant` instead of
letting non-nullish Unicode-only space or empty string bypass that fallback
through the prior `??` row, or inventing a clean restaurant identity via
Unicode `.trim()`.

## Tip adaptations

- Tip `app/(tabs)/settings.tsx` already owns hub soft-refresh /
  hubLoadErrorRestaurantId / Terms row / account-deletion session clear chrome;
  this cut ports only the Settings profile restaurant-name pin onto that tip
  shape.
- Focused invent adapted for tip-owned Home / Ask Mise greeting / thinking /
  briefing.lead / Autonomy / Memory / Activity / Support / Privacy / Inventory
  Count / Insights subtitle restaurant.name + cuisine ASCII-C pins.
- Tip invent leave-alones across 12 restaurant-name invents that previously
  required raw `restaurant?.name ?? t("settings.profile.noRestaurant")` were
  adapted to this soft-seq pin.
- Left Sales Import hero (#1022), Today title (#968), Insights profile (#969),
  branding initials (#967), Settings workspace cuisine (#1023), Settings
  account email / user name display, and workspace switcher `item.name` /
  `cuisine_type ?? metaFallback` alone.

## Verification

- Focused invent **5/5**; invent pins **110** assert call sites counted from source
- Tip invent regression **183/183** (tip #2007: 178; +5)
- `npm run typecheck` passed
- `npm test` **2190/2190** (tip #2007: 2185; +5)
- `npm run security:static` + `security:backend` + `design:static` passed

## Merge

Suggested: … → **#2007** → this PR. Close draft **#1021** when this merges; do
not also merge #1021.

## Classification

Controlled pilot-ready integrity tip. Not App Store submission-ready.
