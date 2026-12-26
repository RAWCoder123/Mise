# Square OAuth failure evidence INSERT tip (2026-11-28)

## Gap

`private.square_oauth_flows.failure_code` is nullable so open and completed
flows can omit failure text. Soft table constraints only forbid completed and
failed together; they do not require `failure_code` when `failed_at` is set.
Hosted `service_fail_square_oauth` stamps a bounded slug on UPDATE, but direct
/ SECURITY DEFINER inserts can still mint unexplained terminal failures.
Client and service_role DML are already revoked.

## Change

- Domain: `validateSquareOauthFailureEvidence` → `missing_failure_code`
- Additive BEFORE INSERT tip only (no NOT NULL / failed_at-implies-code CHECK)
- pgTAP plan = 9 (derived from assertion call sites)

## Alone-OK

Orthogonal to tip stacks through #1653 / ready cuts of mise_actions failure
evidence (#1305 / #1647), sales_imports failure (#1322 / #1649), and
supplier-email delivery failure (#1323 / #1652). Existing begin writers INSERT
open flows without `failed_at`. Contested merge: none expected — no fixture
INSERTs a successful failed flow without `failure_code`.

## Verification

Recorded in the ready-cut report after local runs on this branch.
