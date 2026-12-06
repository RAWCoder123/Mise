# Purchase-line credit attachments (2026-11-25; ready cut 2026-12-05)

## Summary

Managers can verify a post-hoc attachment from an unlinked credit purchase line
to the same-supplier purchase line it offsets. Document-stated
`purchase_lines.credits_line_id` remains immutable and is never rewritten.

Ready-cut from draft #1257 onto `origin/main` (`78da7376`) as
`cursor/mise-purchase-line-credit-attachments-ready`. Companion note:
`docs/automation-reports/2026-12-05-purchase-line-credit-attachments-ready.md`.

## Why

MISE-004C allows `credits_line_id` only when the source document names the
original line. Credits that omit that reference stay permanently unlinked on
the append-only ledger. Operators needed a fail-closed, revocable way to record
the offset without mutating history or inventing fuzzy matches.

## Scope

- Additive table `purchase_line_credit_attachments` (RLS select-only)
- SECURITY DEFINER RPCs `attach_purchase_line_credit` /
  `revoke_purchase_line_credit_attachment`
- Demo/hosted repository parity
- More → Attach invoice credits UI (EN / ES / zh-Hans)
- Export + security allowlists
- Domain / demo / migration / pgTAP tests

## Alone-OK

Complementary to #1238 browse, #1250 inventory links, #1251 manual entry,
#1252 item-key aliases, #1253 correction, #1254 seed, #1255/#1256/#1567 spend
grounding. Activity vocabulary includes sibling link/alias event names for
merge-order safety. No FEFO, receive, or purchase-authority changes.

## Merge order

Merge after #1567; then #1252 item-key aliases. Close #1257 when this ready cut
merges.

## Verification

Assertion call sites counted from source (not from a passing run):

- `tests/purchaseLineCreditAttachments.test.ts`: 14
- `tests/purchaseLineCreditAttachmentsDemo.test.ts`: 16
- `tests/purchaseLineCreditAttachmentsMigration.test.ts`: 36
- Focused suites: 13 `test()` blocks

See PR test plan for executed gates.
