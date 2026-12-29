# Gmail provider_subject padded identity key evidence

Date: 2026-12-01  
Baseline: `origin/main` @ `78da7376`  
PR tip: Fail closed blank or padded Gmail credential provider_subject identity keys

## Gap

`private.gmail_credentials.provider_subject` is NOT NULL and bounded only by
`length(...) between 1 and 255` on current main — no trim-equality. Leading /
trailing whitespace and whitespace-only values of length 1–255 are accepted.
`restaurant_id` is unique (one credential per restaurant), so this is a weaker
invent than a globally unique twin, but padded values still corrupt the durable
Google account identity bound 1:1 to a restaurant Gmail credential for
supplier-email send, reconnect continuity, and exact-equality audit of the OAuth
subject. Hosted `private.service_complete_gmail_oauth` validates length but does
not btrim. Edge `gmail-oauth-callback` reads Google `sub` through `stringField`
without trimming.

## Fix

- Domain: `invalid_provider_subject_shape` via
  `validateGmailProviderSubjectEvidence` / `assertGmailProviderSubject`
- Additive BEFORE INSERT OR UPDATE tip + NOT VALID CHECK requiring
  `provider_subject = btrim(provider_subject)`
- pgTAP plan=10 from assertion call sites
- Does not rewrite Gmail OAuth complete or Edge gmail-oauth-callback /
  `_shared/gmail` writers

## Alone-OK

Orthogonal to #1382–#1406. Soft additive with Gmail provider_subject locale pin
#464 (ASCII class would also reject spaces once landed; this tip remains the
explicit unpadded shape guard + domain evidence on current main).

## Verification

- `npm run typecheck`
- focused suite 4/4
- `npm test`
- `npm run security:static` + `security:backend` + `design:static`
- Docker unavailable for `supabase:test`; plan derived from assertion call sites
