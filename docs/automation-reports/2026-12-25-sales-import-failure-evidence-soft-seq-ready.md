# Soft-seq ready cut: sales_imports failure evidence

Date: 2026-12-25  
Stacked on tip **#1817** @ `06a579bc`  
Branch: `cursor/mise-sales-imports-failure-evidence-soft-seq-ready`  
Soft-seq ready-cut of alone-OK **#1649** (draft **#1322**)

## Gap

`sales_imports.error_message` is nullable because non-failure statuses
(`queued`, `processing`, `completed`) legitimately leave it null. Soft table
constraints do not require failure text on failed rows. Hosted
`service_record_square_sync_failure` already stamps a bounded reason, but
direct / `service_role` inserts can still mint unexplained failed imports.
Client DML is already revoked; service_role / direct INSERT paths still
reach the table.

## Change

- Domain helper `validateSalesImportFailureEvidence`
  (`missing_error_message`)
- Additive migration renamed
  `20261209050000` → `20261210630000_sales_import_failure_evidence.sql`
  past tip approved count-session submit-time evidence `20261210620000`
- BEFORE INSERT tip only — intentionally **no** NOT NULL /
  status-implies-error CHECK (preserves non-failure rows)
- Does not rewrite Square sync / CSV import writers
- Does not require failure evidence for queued / processing / completed
  statuses
- Failure UPDATEs remain allowed (INSERT-only tip)
- pgTAP plan derived from assertion call sites

## Soft-seq

Cherry-pick of `e45ed5dc` onto tip **#1817** was clean.

- Tip fixtures INSERT completed / processing / queued rows without
  `error_message` — left alone
- No tip-stack fixture INSERTs a successful `failed` row without failure text
- Tenant-isolation metadata secret probe still expects reject (boolean false)
  whether this tip or the metadata CHECK fires first — no soft-seq stamp
- Orthogonal to tip stacks through #1817 (approved count-session submit-time /
  submitter, supplier email delivery failure, recipe confirmed-by, outreach,
  OAuth, POS catalog evidence)

## Verification

- Assertion call sites from source: TS `assert.*` **29**; pgTAP plan **8**
- focused suite — **4/4** passed
- `npm test` — **1256** total / **1249** pass / **0** fail / **7** cancelled
- `npm run typecheck` — passed
- `npm run design:static` / `security:static` / `security:backend` — passed
- `npm run supabase:test` — not run (Docker unavailable)

## Close when merged

**Supersedes #1649 / #1322** — close those when this merges; do not also merge
them.

Deploy the additive migration before hosted use.
