# iOS privacy manifests (required-reason APIs)

Date: 2026-12-31  
Branch: `cursor/mise-ios-privacy-manifests-ready`  
Base: `origin/main` @ `78da7376`  
Supersedes draft: **#216** / closed historical **#113**

## Problem

EAS/App Store builds only declared required-reason API usage inside dependency
`PrivacyInfo.xcprivacy` files. Apple’s static analysis often misses static
CocoaPods PrivacyInfo and rejects uploads with ITMS-91053. Closed PR #113 and
draft #216 patched this earlier but never landed on `main`. Tip soft-seq stack
through **#1943** also lacks the app-level aggregate.

## Change

- Aggregate required-reason API declarations into `expo.ios.privacyManifests`
  in `app.json`, copied from installed dependency PrivacyInfo files:
  - UserDefaults `CA92.1` (expo-constants, expo-localization, React Native)
  - FileTimestamp `0A2A.1`, `3B52.1`, `C617.1` (expo-file-system, AsyncStorage, RN)
  - DiskSpace `85F4.1`, `E174.1` (expo-file-system)
  - SystemBootTime `35F9.1` (RN boost) — missing from draft #216
- Pin the contract in `scripts/ios-native-prereq.mjs` and `tests/security.test.ts`.
- Document the gate in `docs/testflight-readiness.md`.

## Out of scope

- Membership revalidation fail-closed (also in closed #113) — deferred behind
  open session-hydrate work.
- Additional ITMS-91053 categories Apple may email after the first TestFlight
  upload; fold those into the same aggregate when discovered.

## Verification

- `npm run typecheck`
- Focused security pin for privacy manifests
- `npm test`
- `npm run security:static` / `security:backend` when applicable
