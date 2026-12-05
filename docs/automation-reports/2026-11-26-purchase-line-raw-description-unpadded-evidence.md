# Purchase-line raw_item_description unpadded evidence

Date: 2026-12-05  
Branch: `cursor/mise-purchase-line-raw-description-unpadded-ready`  
Base: `origin/main` @ `78da7376`  
Ready re-cut of #1285

## Gap

`public.purchase_lines.raw_item_description` is required on current main. Hosted
`private.purchase_line_text` already btrims that label before append, and
product `boundedText` trims before normalize, but every other insert path
(direct service_role inserts, append helpers that skip the ingest preflight,
future writers) can still stamp padded descriptions onto the append-only ledger
because the existing CHECK only requires `length(btrim(...)) between 1 and 500`.

`raw_item_description` is the durable source wording for the line and the input
to `normalized_item_key`. Padding invents provenance beside the hosted trimmed
store even when the normalized key still agrees.

## Change

- Domain: `invalid_raw_item_description_shape` via
  `purchaseLineRawDescriptionEvidence.ts`
- Product `normalizePurchaseLineInput` fails closed on blank or padded
  descriptions
- Additive BEFORE INSERT trigger
  `private.enforce_purchase_line_raw_description_unpadded_evidence`
- Separate NOT VALID CHECK
  `purchase_lines_raw_item_description_unpadded_check`
- pgTAP plan=10 from assertion call sites (blank/padded direct rejects; RPC
  blank fail-closed; RPC padded trim accept; trimmed direct accept)

## Alone-OK

Orthogonal to purchase-line feature stack #1238/#1250–#1258, document-reference
#1283/#1518, unit/pack unpadded #1284/#1520, normalized_item_key #1286/#1519,
cntrl locale pin #414, ASCII-C pin #859, and inventory security tips
#1259–#1282/#1517. Does not rewrite `ingest_purchase_lines` or
`append_purchase_line`. Constraint name is separate from the existing
length/cntrl CHECKs. Soft-sequential with #1284/#1520 and #1286/#1519 on
`purchaseLines.ts`.

## Verification

- `npm run typecheck` — passed
- focused raw-description unpadded suite — 4/4 passed
  (`purchaseLineRawDescriptionUnpaddedEvidence`)
- `npm run security:static` + `security:backend` — passed
- `npm run supabase:test` — Docker unavailable; plan=10 committed from
  assertion call sites
