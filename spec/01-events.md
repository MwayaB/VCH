# 01. Event model

## Envelope

| Field | Required | Meaning |
|---|---|---|
| `vch` | yes | Spec version, `"0.1"` |
| `id` | yes | `urn:vch:evt:sha256:<hex>`: SHA-256 of the JCS-canonical envelope without `id` and `proofs` |
| `type` | yes | Event type below, or a namespaced extension |
| `stream` | yes | DID of the stream owner |
| `seq` | yes | 0-based counter within the stream |
| `prev` | if seq > 0 | id of the previous event in the stream |
| `signer` | yes | DID URL of the signing key: the stream owner or a delegate |
| `subjects` | yes | DIDs the event is about. They get read access. |
| `refs` | no | Typed links: `about`, `supersedes`, `settles`, `settledBy`, `acknowledges`, `disputes`, `resolves`, `appeals`, `under` |
| `claimedAt` | yes | Signer's claimed time. Untrusted. |
| `payload` or `payloadCommitment` | exactly one | Public fields, or salted per-field digests (default) |
| `proofs` | yes | One or more signatures |

One signer per envelope. A counterparty acknowledgement is a separate event in the counterparty's own stream.

## Delivery and custody

- When it creates an event, the signer MUST make the envelope and a wrapped content key available to every DID in `subjects`.
- Delivery must reach storage the subject controls or can export from. A host that serves both signer and subject satisfies this only if the subject can export a complete copy (see `09-export-bundle.md`).
- Where envelopes are stored and how they are fetched is outside the core. Profiles may define it.
- Failure to deliver does not invalidate an event. It means the subject may be unable to read or present it, and verifiers may flag it.

## Event types

| Family | Events |
|---|---|
| Agreement | `AgreementRecorded` (rental, tuition, supply, employment, any terms) |
| Invoice | `InvoiceIssued`, `InvoiceAccepted`, `InvoiceRejected`, `InvoiceCancelled`, `CreditNoteIssued` |
| Payment | `PaymentRecorded` (obligation reference optional), `PaymentConfirmed`, `RefundIssued` |
| Loan | `LoanOriginated` (schedule inline), `RepaymentRecorded`, `DelinquencyNoticed`, `DefaultDeclared`, `LoanRestructured`, `LoanClosed` |
| Identity and authority | `IdentityAttested`, `WalletOwnershipProven`, `IdentityLinked`, `AttestationRevoked`, `KeyRotated`, `AuthorityDelegated` |
| Dispute | `DisputeOpened`, `DisputeResponded`, `EvidenceSubmitted`, `DisputeResolved`, `AppealFiled`, `DisputeWithdrawn`, `CorrectionIssued`, `SubjectStatementAdded` |
| Anchoring | `StreamCheckpoint` |

Design notes:
- `PaymentRecorded` replaces PaymentSettled and PartialPaymentRecorded. Partial or complete is derived from amounts.
- `RepaymentScheduled` is dropped: the schedule is part of `LoanOriginated`, changes go through `LoanRestructured`.
- `RecordContested` is folded into `DisputeOpened` (kind field). `IdentityRevoked` becomes `AttestationRevoked`.
- There is no non-commercial event family. See `00-overview.md`.

## Invoices

An invoice is a lightweight artifact that originates a commercial transaction.

- **Minimal invoice:** `issuer`, `amount`, `currency`. Everything else (recipient, line items, terms, due date, related documents) is optional.
- **Retroactive issue is allowed.** An invoice may be issued before, at, or after payment, with no time limit. Reducers derive a `retroactive` flag when the invoice's anchor time is later than the earliest linked payment.
- **Linking payments.** The primary link is made by the payer: a `PaymentRecorded` with a `settles` ref to the invoice, which also acknowledges the invoice (E1). When payment comes first, the issuer links afterwards with a `settledBy` ref from the invoice to the payment. A link is valid only if the payment's payee is the invoice's issuer or an address the issuer declared in `settlementPreference`. A payment attaches to at most one invoice. A second claim flags both as `Conflict`.
- **Link by the issuer alone is E0.** If only the invoice side makes the link, nobody else has agreed it relates to that payment. An `InvoiceAccepted` from the payer, or a `settles` ref from the payer's `PaymentRecorded`, lifts it to E1. Interpreters SHOULD NOT count a link-by-issuer-only as commercial revenue (see threat model).
- **Cancellation** is valid only if no payment is linked and the invoice has not been accepted. Afterwards use `CreditNoteIssued`.
- **Overdue** is derived from the due date and the verifier's clock, never recorded.
- Paid means `payments - refunds + credits >= amount`. Overpayment is flagged, not rejected.

## Receipts

An event may cite tax-authority receipts in a `receipts` list. A receipt evidences the commercial transaction, not the payment method, and is graded separately from settlement. See `12-receipts.md`.

## Loans

`Originated -> Active -> (Delinquent) -> (Defaulted) -> Closed`. Delinquent is derived from the schedule and missing `RepaymentRecorded` events.

`DefaultDeclared` is treated as established only if all hold:
1. A `DelinquencyNoticed` event exists for the missed installment.
2. The cure period in the loan terms has elapsed.
3. No open dispute concerns the loan or those installments.
4. The borrower received the notice (acknowledged, or delivery proof).

Otherwise reducers mark it `Unestablished`. This restricts when an adverse declaration counts. It does not require anyone to publish anything. `LoanClosed` reasons: `repaid`, `settled`, `written_off`.

## Evidence grades (derived)

Evidence is never required. Grades describe what exists.

| Grade | Meaning |
|---|---|
| E0 | Self-asserted: signed by its issuer only |
| E1 | Counterparty-acknowledged: a matching event from the other party |
| E2 | Settlement-evidenced: the verifier can check the settlement independently, from public data or from an operator-signed record (see `03-signing-anchoring.md`) |
| E3 | Independently attested: an attester, regulator or resolver signed a statement about it, including an attested import of a payment record |

A verifier may weight grades but not reinterpret them. Provenance is not truth: an E2 payment proves value moved between two addresses, not that goods were delivered, that it was for this invoice, or that the parties are unrelated.

## Derived event status

`Asserted`, `Acknowledged`, `Evidenced`, `Disputed`, `Corrected` (superseded by `CorrectionIssued`), `Annulled`. Nothing is deleted. Corrected and annulled events remain retrievable with the reason attached.
