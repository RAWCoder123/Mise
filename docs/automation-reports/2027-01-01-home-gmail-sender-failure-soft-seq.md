# Soft-seq: Surface Gmail sender failures on the Home operating brief

Date: 2027-01-01 00:00Z

## Summary

Soft-seq ready-cut of alone-OK draft **#208** onto tip **#1967**
(`cursor/mise-count-session-begin-resume-soft-seq-ready` @ `86874886`).

Home could look on-track while Gmail was `needs_reauth` or `restricted`. This
loads evidenced email connection health into the operating brief so broken
senders escalate pulse, monitoring, Home banner, and morning/pre-service
findings without inventing send success.

## Tip adaptations

- Preserve tip `fetchPurchaseLineNetByItem` fail-closed net read alongside the
  new `fetchEmailConnectionState` load in `fetchOperatingBrief`.
- Keep tip daily-phase timezone Unicode/invalid fail-closed proof and add the
  Gmail urgent-finding proof beside it.
- Soft contested tip stack through count-session begin-or-resume / inventory
  usage + adjustment ledgers / waste recovery / on-hand preflights /
  soft-refresh / draft-preserve / MISE-004B / membershipless deletion /
  Terms/Privacy/Support URL fail-closed / hosted password reset / inventory
  item create remains intact.

## Paths

- `services/application/operatingBrief.ts`
- `services/domain/operatingBrief.ts`
- `services/domain/dailyPhaseBrief.ts`
- `app/(tabs)/home.tsx`
- `i18n/catalog.ts`
- `tests/operatingBrief.test.ts`
- `tests/dailyPhaseBrief.test.ts`
- `docs/automation-reports/2026-08-27-home-gmail-sender-failure.md`
- `docs/automation-reports/2027-01-01-home-gmail-sender-failure-soft-seq.md`

## Verification (assert call sites counted from source)

Gmail invent pins only (not whole-file totals):

- operatingBrief Gmail tests: 8 + 1 + 2 + 2 = **13**
- dailyPhaseBrief Gmail test: **4**
- Combined invent pins: **17**

Gates on this tip cut:

- `npm run typecheck`: passed
- focused `tests/operatingBrief.test.ts` + `tests/dailyPhaseBrief.test.ts`: passed
- `npm test`: **2000**/2000 (tip #1967 recorded 1995; **+5**)
- `npm run security:static`: passed
- `npm run security:backend`: passed
- `npm run design:static`: passed

## Suggested merge

… → **#1967** → this PR (close draft **#208** when it merges; do not also merge
#208).

## Do not redo

- Contested receive checklist #670 / #1108–#1109
- Leave-alone approval pairing #1365/#1366
- CONFLICTING recipe unlink #135
- Tip stack through **#1967** / alone-OK **#1944**/#216 / absorbed #388
- Soft-seq for Home POS connection failure **#206** remains a separate alone-OK
  candidate (not absorbed by this Gmail cut)
