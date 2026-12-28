# Activity event error_code padded identity key evidence (soft-seq ready)

Date: 2026-12-28  
Branch: `cursor/mise-activity-error-code-padded-soft-seq-ready`  
Base tip: **#1886** @ `7fbfb2e7` (`cursor/mise-action-error-code-padded-soft-seq-ready`)  
Alone-OK / main tip superseded: **#1514** (ready re-cut of **#1417**)  
Feature cherry-pick: `d43e25b4` → clean on tip

## Gap

`public.activity_events.error_code` is nullable text with no shape CHECK on
current main. Leading / trailing whitespace and whitespace-only values are
accepted. Hosted `private.append_activity_event` (via
`public.service_append_activity_event`) stamps
`nullif(left(trim(p_error_code), 80), '')` so the happy path stores a trimmed
failure label. Trusted direct inserts, fixtures, and future writers can still
stamp padding and invent a durable failure label that no longer exact-equals
sibling failure labels used for audit replay, filtering, and operator-facing
failure classification.

## Soft-seq

- Stacked on tip **#1886** @ `7fbfb2e7`
- Cherry-pick of `d43e25b4` clean
- Migration `20261202000000` → `20261211330000` past tip mise-action
  error_code padded `20261211320000`
- Assertion call sites from source (TS `assert.*` dedicated suite): counted in
  verification
- **Supersedes #1514/#1417** — close those when this merges; do not also merge
  #1514
- Tip has no activity_events failure-evidence clash for `status=failed` probes;
  padded error_code tip is soft additive with tip activity idempotency
  (#1880) and trigger_type (#1883) padded tips

## Fix

- Domain: `invalid_error_code_shape` via
  `validateActivityEventErrorCodeEvidence` / `assertActivityEventErrorCode`
- Additive BEFORE INSERT tip + NOT VALID CHECK requiring
  `error_code is null or error_code = btrim(error_code)`
- pgTAP plan=11 from assertion call sites
- Does not rewrite `append_activity_event` /
  `service_append_activity_event`

## Alone-OK

Orthogonal to tip stack through #1886 (mise-action error_code / supplier-email
last_error_code / finding-decision finding_id / activity-event trigger_type /
restaurant-task / supplier-delivery / activity-event idempotency /
finding-decision client/idempotency / mise-action idempotency / action-outcome /
supplier-confirmation / restaurant-memory / modifier-recipe-adjustment /
operational-issue / recalculation / purchase-decision / POS location /
purchase-line / supplier item / inventory evidence / supplier-email
failure-evidence / mise_actions failure-evidence). Soft additive with
activity_events.error_code cntrl locale pin #575.

## Suggested merge order

… → **#1886** → this PR (close #1514/#1417 when this lands; do not also merge
#1514; this already includes #1886…#1690).
