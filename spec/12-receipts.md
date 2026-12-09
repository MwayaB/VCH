# 12. Receipts

Status: draft. The scheme notes at the end are understood from public descriptions of Malawi's Electronic Invoicing System and have to be checked against the tax authority's own documentation.

A receipt is a record issued under a tax authority's invoicing scheme. It evidences the commercial transaction, whatever method paid for it. It is event-level evidence, separate from the settlement method.

## Shape

Either side may cite receipts in its own event: an issuer in `InvoiceIssued`, a payer in `PaymentRecorded`. `url` is optional when the verifier can derive the validation address from the number.

```json
"receipts": [
  { "scheme": "mra-eis", "number": "...", "url": "<validation URL from the receipt's QR code>" }
]
```

A photograph of a paper receipt may be kept as a committed document (`documents`). It is not evidence on its own, because it is easy to alter. The number and validation URL are what a verifier or attester can check.

## The check

A verifier, or an attester acting for it, checks the receipt with the issuing authority. The receipt counts only if its issuer, amount and date match the event citing it.

## Grades

| Situation | Grade for the commercial transaction |
|---|---|
| The authority confirms the receipt and it matches the event | E3 |
| Both sides' signed events cite the same receipt number | E1 |
| A photo only, or a number that does not match | E0 |

These grades apply to the invoice or payment event that cites the receipt. The payment's settlement is graded separately, by its own method (see `11-settlement-methods.md`). A receipt does not change how a cash, mobile money, bank or on-chain payment is graded.

## What a receipt does and does not show

- It shows that the authority registered a sale reported by the issuer.
- It does not show that this payer made the purchase. A receipt is a bearer document: whoever holds it can cite it.
- It does not by itself show that payment happened. Whether a receipt implies payment depends on what it states, and a tax invoice for a sale on credit does not.

## Rules

- A receipt attaches to at most one payment. If two payments cite the same receipt, both are flagged `Conflict`.
- Tying a receipt to a payer needs more than the receipt: the issuer's signed invoice naming the payer, a matching payment settlement (for example an attested mobile money record with the same amount and time), or the issuer's acknowledgement.
- Faking a sale through a registered scheme means reporting it to the authority, and tax is due on reported sales.

## Payer-side capture

A payer can cite a receipt from an issuer who does not use VCH at all. The payer's app scans the receipt's QR code, checks it with the authority, and the payer signs a `PaymentRecorded` that cites it. This lets customers of registered businesses build history without the merchant adopting anything. It is weaker than an issuer-signed invoice, for the bearer-document reason above.

## Relation to fiscal invoicing

For an issuer registered with the scheme, the scheme's invoice is the legal document. The VCH invoice does not replace it. It cites the receipt, and a billing app should create both together. VCH does not implement tax reporting.

## Privacy

A receipt can reveal the issuer's tax identity and the items sold. Receipt fields are ordinary payload fields and can be disclosed selectively. A verifier that checks a receipt with the authority reveals to the authority that it asked.

## Scheme notes: `mra-eis` (draft)

As publicly described:
- Each receipt or invoice carries a unique number and a QR code that opens a validation URL on the authority's system. The sale is registered with the authority.
- Offline receipts are signed on the device and synchronised later, so they may not be checkable until the authority has them.
- The scheme covers VAT-registered businesses. Smaller businesses may issue no registered receipts.

## Open questions

- Whether the validation page returns machine-readable data (issuer, amount, date, items) that a verifier or attester can fetch, and under what access terms.
- How to name a payer-side event's payee when the issuer has no DID. The receipt identifies the issuer, but the event needs a party reference.
- Whether receipts carry any buyer identifier, which would reduce the bearer-document problem.
- Whether third-party billing software needs the tax authority's approval to issue scheme receipts for registered businesses. Public descriptions say invoices must come from the scheme's own system or from approved systems.