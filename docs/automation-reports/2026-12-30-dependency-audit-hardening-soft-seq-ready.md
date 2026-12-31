# Soft-seq: transitive dependency audit hardening

Date: 2026-12-30 17:00Z  
Alone-OK / main tip superseded: **#1459** (also supersedes draft **#1429**)  
Soft-seq tip base: **#1936** @ `a36897bf`  
Branch: `cursor/mise-dependency-audit-hardening-soft-seq-ready`

## Why

`npm audit --audit-level=high` remains broken on current `origin/main`
(`78da7376`) and on tip #1936. Private-beta / TestFlight gates require the
high-severity audit to pass without forcing an Expo major bump.

## Soft-seq

- Cherry-pick of invent `4522a750` clean onto tip #1936 (no package overlap)
- Soft additive: refresh overrides for advisories published after the invent:
  - `node-forge` `^1.4.4` → `^1.4.7`
  - `minimatch` `^11.0.10` → `^11.0.25`
  - add `domutils` `^4.1.2` (clears high findings under `react-native-svg` /
    `css-select` / `posthog-react-native`)
- No migration
- Soft contested: none
- Soft additive with tip pilot-readiness / verification-gate / cupful-alias /
  MISE-005D stack
- **Supersedes #1459 / #1429** — close them when this merges; do not also merge
  those

## Verification

- Soft contested: none
- Soft additive override refresh for current advisories (node-forge / minimatch /
  domutils)
- `npm audit --audit-level=high` → **pass** (0 high/critical; 7 moderate remain
  under Expo tooling / svg select chain)
- `npm run typecheck` → pass
- `npm test` → **1842** / **1842** pass / 0 fail / 0 cancelled (matches tip
  #1936; no dedicated product tests — package overrides only)
- `npm run security:static` → pass
- `npm run security:backend` → pass
- `npm run design:static` → pass

## Suggested merge order

… → **#1936** → this PR (close #1459/#1429 when it merges; this already includes
#1936…#1690).
