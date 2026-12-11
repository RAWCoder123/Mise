# Count-session source authority soft-seq ready (2026-12-11)

- Draft tip: #393 (`cursor/mise-count-session-source-authority` @ `2f790ec6`)
- Ready branch: `cursor/mise-count-session-source-authority-soft-seq-ready`
- Soft-seq base: #1702 (`cursor/mise-reject-far-past-ledger-soft-seq-ready`)
- Supersedes: draft #393 and client-only #388 (do not also merge those drafts)

## Why

Authoritative on-hand replaces must come from audited multi-item count-session
approval. Inventory detail previously queued single-item `operator_count`
replaces, and `record_inventory_event` accepted manager `count` rows without
session provenance.

## Recon against tip #1702

- Migration renamed to `20261105220000_inventory_count_session_source_authority.sql`
  (after far-past `20261105210000`)
- Kept tip station-transfer UI resets; default ops reset to `receipt` (count retired)
- Transport maps `count_requires_session` alongside tip `zero_quantity_not_allowed`
  and `effective_at_too_old`
- Outbox/validation fixtures keep tip relative `effectiveAt` lookback windows
- i18n view-only copy merges station transfers + count sessions (EN/ES/zh-Hans)
- pgTAP ledger fixtures use relative `now()` timestamps and
  `approve_count_session` seeds so far-past/zero-quantity tip guards stay green
- Far-past count proof inserts via `service_role` with session source (RPC no
  longer accepts count rows)

## Verification

- Ready tip @ `10f133a7` on `cursor/mise-count-session-source-authority-soft-seq-ready`
- `npm run typecheck` — passed
- `npm test` — 756 total / 749 pass / 0 fail / 7 cancelled (inherited withTimeout)
- `npm run security:static` — passed
- `npm run security:backend` — passed
