# Soft-seq ready: Gmail connected sender_email evidence

Date: 2026-12-22 05:00Z  
Baseline tip: **#1804** `cursor/mise-gmail-oauth-failure-evidence-soft-seq-ready` @ `cf65a3e8`  
Branch: `cursor/mise-gmail-connected-sender-evidence-soft-seq-ready`  
Alone-OK / main tip superseded: **#1660** (`cursor/mise-gmail-connected-sender-evidence-ready`) / draft **#1346**

## Gap

`public.restaurant_email_connections.sender_email` is nullable so
not_connected / needs_reauth / restricted rows can omit a sender. Soft table
constraints do not require a non-empty sender when status is connected. Hosted
OAuth completion stamps status=connected together with a normalized
sender_email on INSERT / UPSERT, and claim / supplier-send paths fail closed
when a connected row has a null sender — but any INSERT that reaches the table
can still mint connected without a sender, so Settings and readiness UI can
show connected without a verified address. Authenticated client DML is already
revoked; service_role / SECURITY DEFINER / direct INSERT paths still reach the
table. Fail and disconnect writers INSERT not_connected / needs_reauth /
restricted with sender null.

## Soft-seq recon

Cherry-picked `66ce63c2` onto tip `#1804` with clean auto-merge. Migration
renamed forward from `20261209160000` →
`20261210500000_gmail_connected_sender_evidence.sql`
so it sorts after tip
`20261210490000_gmail_oauth_failure_evidence.sql`.

Soft contested fixtures:

- Tip stacks through `#1804` already stamp `sender_email` on every connected
  INSERT fixture (pilot controls, supplier-send integrity / envelope / ABA,
  durable supplier identity, tenant isolation). No tip coexistence stamp
  required.
- Tip `#1804` Gmail OAuth failure_code (and sibling OAuth tips) guard
  `private.gmail_oauth_flows` only — no fixture diff on
  `restaurant_email_connections`.
- Leave not_connected / needs_reauth / restricted inserts without sender alone
  (intentionally no NOT NULL / connected-implies-sender CHECK). Does not invent
  `last_verified_at` when connected.

## Changes

- Domain helper `validateGmailConnectedSenderEvidence` (`missing_sender_email`)
- Additive BEFORE INSERT tip only (intentionally **no** NOT NULL /
  connected-implies-sender CHECK — leaves non-connected rows and connected
  UPDATEs alone)
- Exception message: `Gmail connected sender email is required`
- pgTAP plan=9 from assertion call sites
- TS static test migration path updated to the renamed soft-seq timestamp

## Verification

- `npm run typecheck` — passed
- Focused: `tests/gmailConnectedSenderEvidence.test.ts` — **4/4**
- Assertion call sites from source (TS `assert.*`): **32**
- pgTAP plan from source: **9** (assertion call sites: **9**)
- `npm test` — 1204 total / 1197 pass / 0 fail / 7 cancelled
  (inherited `recalculationCycles.test.ts` timeout-harness cancellations;
  unrelated to this tip; same pattern as prior soft-seq tips)
- `npm run security:static` / `security:backend` / `design:static` — passed
- Docker unavailable for `npm run supabase:test` (pgTAP source committed, plan=9)

## Supersedes

- Alone-OK / main tip **#1660** (and draft **#1346**)

Do not also merge those once this soft-seq PR merges. Suggested merge order:
… → **#1804** → **this PR**.

## Out of scope

- Contested receive (#670 / #1108–#1109)
- Leave-alone approval pairing (#1365 / #1366)
- Campaign paused `approved_at` already-ready **#1349** (do not re-cut)
- Tip stack through #1804 / #1803 / #1802 / #1798 / #1797 / #1796 / #1690–#1695
  (already on tip)
