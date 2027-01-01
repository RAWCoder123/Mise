# Soft-seq: Surface POS connection failures on the Home operating brief

Date: 2027-01-01 01:00Z

## Summary

Soft-seq ready-cut of alone-OK draft **#206** onto tip **#1968**
(`cursor/mise-home-gmail-sender-failure-soft-seq-ready` @ `e79c14a6`).

Home could look on-track while a POS provider reported `status === "error"`.
This loads evidenced POS integrations into the operating brief so broken
connections escalate pulse, monitoring, Home banner, and morning/pre-service
findings without inventing sale counts.

## Tip adaptations

- Preserve tip `fetchPurchaseLineNetByItem` fail-closed net read and tip
  `fetchEmailConnectionState` Gmail sender health alongside the new
  `fetchPosIntegrations` load in `fetchOperatingBrief`.
- Keep tip Gmail connection classification, monitoring, pulse escalation, and
  Home/phase routing; POS failures take banner priority only when no primary
  menu risk is present, then Gmail.
- Keep tip daily-phase timezone Unicode/invalid fail-closed proof and add the
  POS urgent-finding proof beside the tip Gmail finding proof.
- Soft contested tip stack through Home Gmail sender failure / count-session
  begin-or-resume / inventory usage + adjustment ledgers / waste recovery /
  on-hand preflights / soft-refresh / draft-preserve / MISE-004B /
  membershipless deletion / Terms/Privacy/Support URL fail-closed / hosted
  password reset / inventory item create remains intact.

## Paths

- `services/application/operatingBrief.ts`
- `services/domain/operatingBrief.ts`
- `services/domain/dailyPhaseBrief.ts`
- `app/(tabs)/home.tsx`
- `i18n/catalog.ts`
- `tests/operatingBrief.test.ts`
- `tests/dailyPhaseBrief.test.ts`
- `docs/automation-reports/2026-08-27-home-pos-sync-failure.md`
- `docs/automation-reports/2027-01-01-home-pos-connection-failure-soft-seq.md`

## Verification (assert call sites counted from source)

POS invent pins only (not whole-file totals):

- operatingBrief POS tests: 9 + 1 + 2 = **12**
- dailyPhaseBrief POS test: **4**
- Combined invent pins: **16**

Gates on this tip cut:

- `npm run typecheck`: passed
- focused `tests/operatingBrief.test.ts` + `tests/dailyPhaseBrief.test.ts`: passed
- `npm test`: **2004**/2004 (tip #1968 recorded 2000; **+4**)
- `npm run security:static`: passed
- `npm run security:backend`: passed
- `npm run design:static`: passed

## Suggested merge

… → **#1968** → this PR (close draft **#206** when it merges; do not also merge
#206).

## Do not redo

- Contested receive checklist #670 / #1108–#1109
- Leave-alone approval pairing #1365/#1366
- CONFLICTING recipe unlink #135
- Tip stack through **#1968** / alone-OK **#1944**/#216 / absorbed #388 / #208
