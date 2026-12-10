# 12. Fiscal receipts

Status: draft profile. The scheme notes are understood from public summaries of Malawi's Electronic Invoicing System and have to be confirmed against the tax authority's own developer documentation. They do not block Phase A.

A fiscal receipt supports one claim: `fiscal.registered`. A tax authority registered a document with these details. It is not proof that an obligation exists, was accepted, was performed or was paid (`13-claims-and-evidence.md`). The claim attaches to an obligation event or to a payment event. It is independent of how the payment was made.

## Evidence sources

| Source | Produced by | What it shows | Who can verify it |
|---|---|---|---|
| Issuer's copy (POS record, PDF) | The issuer | What the issuer holds, with the authority's identifiers | Nobody until checked |
| Payer's copy (paper, PDF, photo, QR scan) | The issuer, handed over | What the payer was given | Nobody until checked. A bearer document |
| Embedded QR and validation token | The terminal or the authority | A claim that the sale was validated | Depends on the token (below) |
| Authority lookup result | The authority, at query time | The record as it stood at that time | The querier, at that moment |
| Authority-signed attestation | The authority, if it issues them | A durable statement reusable by third parties | Anyone with the authority's key |
| Third-party attester's finding | An attester who checked the authority | That attester's finding | By trust in the attester |

Each is recorded separately as evidence or as an observation. Nothing is graded.

## What to capture

An `EvidenceRecorded` event with `claim: "fiscal.registered"` and `kind: "fiscal-receipt-copy"` carries in `item`, as available:

- `scheme` and receipt `number`
- the QR payload, verbatim, exactly as scanned
- the issuer's tax ID (as a salted commitment), terminal ID and serial number
- amount and date as printed
- `origin`: `online` or `offline`
- the source (`source.heldBy`): the issuer's copy or the payer's copy
- a photograph as a committed document in `documents`, optionally. It is not evidence on its own, since it is easy to alter

## Observation

Procedure `mra-eis/lookup`: the observer resolves the receipt with the authority and compares the response to the VCH event. It records which fields matched, which did not, and the result.

- A lookup is true at the time it was made. Cancellations and credit notes can later change the authority's record, so lookups are repeated, not trusted indefinitely.
- An offline-origin receipt is provisional until it has synchronised. A lookup may return `not-found` until then.
- A lookup tells the authority which receipt was checked and by whom. Verifiers should consider that cost.

## The token problem

The authority's description of its offline procedure uses an HMAC with a secret key issued per terminal. An HMAC can only be checked by someone holding the secret, which is the terminal and presumably the authority. A lender cannot verify such a token alone, and it works as a key the authority can validate once the receipt synchronises. If the authority's online response is an asymmetric signature under a published key, a third party could verify it offline, which would be much stronger. Which one it is must be confirmed.

## Binding to the issuer

A receipt identifies the issuer by tax ID. To credit `fiscal.registered` to a VCH issuer, the verifier needs a `tax-id` binding between the issuer's DID and that tax ID (`04-identity.md`). Without it, the receipt supports only that a document with these details exists.

## Cancellations and credit notes

The authority records cancellations and credit notes separately. A receipt for a credit note or a cancellation is evidence for `fiscal.registered` on the matching VCH event (`CreditNoteIssued`, `InvoiceCancelled`). A later cancellation can contradict an earlier lookup.

## Payer-side capture

A payer can record evidence for a receipt from an issuer who does not use VCH. The payer's app scans the QR code and records `EvidenceRecorded` against the payer's own `PaymentRecorded`, and an attester or verifier performs the lookup. This lets customers of registered businesses build history without the merchant adopting anything. It is weaker than an issuer-signed invoice, for the bearer-document reason above. A receipt can be tied to one payment at most: if two payments cite the same receipt number, both are flagged `conflict`.

## Relation to fiscal invoicing

For an issuer registered with the scheme, the scheme's invoice is the legal document. The VCH invoice does not replace it. It cites the receipt through evidence, and a billing app should create both together. VCH does not implement tax reporting.

## Privacy

A receipt can reveal the issuer's tax identity and the items sold. Evidence items are ordinary payload fields and can be disclosed selectively.

## Scheme notes: `mra-eis` (draft)

As publicly described:
- Sales are submitted to the authority in real time, and the authority returns a validation URL that the POS turns into the receipt's QR code.
- Offline, the POS generates the validation URL itself, signed with a terminal-specific secret, and synchronises later.
- A receipt carries a terminal ID, a daily serial number, a fiscal logo and the QR code.
- Credit notes, debit notes and cancellations have their own endpoints.
- The law covers every business. The rollout so far has targeted VAT-registered businesses.

## External confirmations (not blocking)

- Whether the online response is an asymmetric signature or only a URL.
- Whether the validation page returns machine-readable fields (issuer tax ID, amount, date, lines, payment type, buyer identifier, status) without authentication.
- How cancellations and credit notes appear when the original receipt is looked up.
- Whether an offline receipt's synchronisation status is visible.
- The terms, rate limits and licensing for a bureau or attester querying in bulk.
- Whether the authority would issue signed attestations.
- Whether third-party billing software needs the authority's approval to issue receipts for registered businesses.
