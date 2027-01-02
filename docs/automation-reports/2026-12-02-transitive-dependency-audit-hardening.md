# Transitive dependency audit hardening

Date: 2026-12-02  
Baseline: `origin/main` @ `78da7376`  
Branch: `cursor/mise-dependency-audit-hardening-main`

## Why

`npm audit` on current main reported **21** findings (**2 critical**, **14 high**, **5 moderate**), failing the private-beta `npm audit --audit-level=high` gate. The critical issues were transitive (`shell-quote`, `cross-spawn`); most highs were also transitive tooling deps under Expo / React Native.

Product tip inventory remains saturated with MERGEABLE PRs (#671/#670/#1246/#711/#712/#1100/#1183/#1249 and many more). Padded-identity invent is dry after #1428. This tip hardens the release gate without inventing another schema tip or re-opening those product PRs.

## Change

- Bump direct `zod` to `^4.6.6`
- Extend `package.json` `overrides` for patched transitive versions:
  - `shell-quote`, `cross-spawn`, `node-forge`, `compression`
  - `zod`, `js-yaml`, `source-map-js`, `browserslist`, `decode-uri-component`
  - `@xmldom/xmldom`, `terser`, `brace-expansion`, `minimatch`, `glob`
  - `ws` default `^8.23.1`, with React Native / Metro / DevTools held on `7.5.14`
- Keep Expo SDK 56 (no forced Expo 52/58 major)

## Verification

- `npm audit` → **0 vulnerabilities**
- `npm audit --audit-level=high` → pass
- `npm run typecheck` → pass
- `npm test` → 683 total / 676 pass / 0 fail / 7 cancelled (pre-existing `recalculationCycles` withTimeout unref flake; addressed by open #1183)
- `npm run security:static` → pass
- `npm run security:backend` → pass
- `npm run design:static` → pass
- `@expo/fingerprint` still loads after `minimatch@11` override

## Classification

Controlled pilot-ready security tip. Not App Store submission-ready by itself.

## Next

Prefer landing open MERGEABLE product tips (#671 recipe unlink, #670 receive discrepancy, #711/#712 pilot readiness gates, #1183 withTimeout settle, #1249 MISE-004B) over inventing more padded-identity tips.
