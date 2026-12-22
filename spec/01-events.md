# 01. Event model

## Envelope

| Field | Required | Meaning |
|---|---|---|
| `vch` | yes | Spec version, `"0.1"` |
| `id` | yes | `urn:vch:evt:sha256:<hex>`: SHA-256 of the JCS-canonical envelope without `id` and `proofs` |
| `type` | yes | Event type below, or a namespaced extension: `<reverse-DNS>/<PascalCaseName>`, for example `org.vch.employment/PayStatementIssued` |
| `stream` | yes | DID of the stream owner |
| `seq` | yes | 0-based counter within the stream |
| `prev` | if seq > 0 | id of the previous event in the stream |
| `signer` | yes | DID URL of the signing key: the stream owner, or a representative or custodian under a valid delegation |
| `subjects` | yes | DIDs the event is about. They get read access |
| `refs` | no | Typed links to other events (below) |
| `claimedAt` | yes | Signer's claimed time. Untrusted |
| `payload` or `payloadCommitment` | exactly one | Public fields, or salted per-field digests (default) |
| `proofs` | yes | One or more signatures |

`refs[].rel` is a closed vocabulary: `about`, `supersedes`, `settles`, `settledBy`, `acknowledges`, `rejects`, `disputes`, `resolves`, `appeals`, `under`, `evidences`, `observes`, `revokes`, `terminates`. Each event type fixes which `rel` values it requires and what they may point at (`02-schemas.md`).

One signer per envelope. A counterparty's acknowledgement is a separate event in the counterparty's own stream. Where a second party's proof is needed inside one event (`IdentityLinked`), it travels in the payload as a counter-proof, not as a second envelope signer.

Locators (URLs, gateway paths) never appear in signed content as something a verifier needs. See `15-hosts-and-locators.md`.

The envelope defined here is the **inner envelope**. Outside the endpoints allowed to read an event, it exists only as a **sealed event**: the inner envelope, padded and encrypted, addressed by its id (`16-sealing-and-delivery.md`). Signing, ids, anchoring and reducers work on the inner envelope and do not change.

## Delivery and custody

- When it creates an event, the signer MUST seal it and deliver a delivery message (the sealed event, or a hint to it, plus that recipient's wraps) to the inbox of every DID in `subjects`. The subject can always read its own records.
- Delivery must reach storage the subject controls or can export from. A host that serves both signer and subject satisfies this only if the subject can export a complete copy (see `09-export-bundle.md`).
- Hosts hold sealed events. They do not hold wraps. Each reader keeps its own, and the signer keeps its own.
- Where sealed events are stored and how they are fetched is outside the core. Profiles may define it.
- Failure to deliver does not invalidate an event. It means the subject may be unable to read or present it, and verifiers may flag it. A sender SHOULD retry (`16-sealing-and-delivery.md`).
- After a verified key rotation, a signer SHOULD re-wrap event keys for the subject's new key on request.
- A public `payload` is for events meant to be public. Every other event uses `payloadCommitment`.

## Event types

| Family | Events |
|---|---|
| Agreement | `AgreementRecorded`, `AgreementAccepted`, `AgreementTerminated` |
| Obligation | `InvoiceIssued`, `ObligationAccepted`, `ObligationRejected`, `InvoiceCancelled`, `CreditNoteIssued`, `PerformanceRecorded` |
| Payment | `PaymentRecorded`, `PaymentConfirmed`, `ReceiptAsserted`, `RefundIssued` |
| Loan | `LoanOriginated`, `RepaymentRecorded`, `DelinquencyNoticed`, `DefaultDeclared`, `LoanRestructured`, `LoanClosed` |
| Evidence | `EvidenceRecorded`, `ObservationRecorded` |
| Identity and authority | `IdentityAttested`, `AttestationRevoked`, `WalletOwnershipProven`, `IdentityLinked`, `KeyRotated`, `AuthorityDelegated`, `AuthorisationGranted`, `AuthorisationRevoked` |
| Dispute | `DisputeOpened`, `DisputeResponded`, `DisputeResolved`, `AppealFiled`, `DisputeWithdrawn`, `CorrectionIssued`, `SubjectStatementAdded` |
| Anchoring | `StreamCheckpoint` |

Design notes:
- `PaymentRecorded` replaces PaymentSettled and PartialPaymentRecorded. Partial or complete is derived from amounts.
- `ObligationAccepted` and `ObligationRejected` replace InvoiceAccepted and InvoiceRejected. They apply to any obligation event, so one pair covers invoices, loans and profile-defined obligations.
- `EvidenceRecorded` replaces EvidenceSubmitted. It attaches evidence to a claim, in or out of a dispute.
- `RepaymentScheduled` is dropped: the schedule is part of `LoanOriginated`, and changes go through `LoanRestructured`.
- `RecordContested` is folded into `DisputeOpened`. `IdentityRevoked` is `AttestationRevoked`.
- `AuthorisationGranted` and `AuthorisationRevoked` are standing permissions for a verifier. They are different from key wrapping (a subject's technical access to content) and from per-request consent (the response to one request). See `06-privacy.md`. They are not the ConsentGranted and ConsentRevoked events removed earlier.
- There is no non-commercial event family. See `00-overview.md`.
- Domain profiles add namespaced event types, for example `org.vch.employment/PayStatementIssued`.
- Sealed events, wraps, delivery messages and receipts, and key-agreement statements are not events (`10-artifacts.md`).

## Obligation events

An **obligation event** asserts an obligation: `InvoiceIssued`, `LoanOriginated`, `LoanRestructured`, and any profile event that declares itself one. Each names an obligee and an obligor (`13-claims-and-evidence.md`). `settles`, `acknowledges` and `rejects` refs point at obligation events.

## Invoices

An invoice is a lightweight artifact that originates a commercial transaction. The issuer is the obligee. The recipient, when named, is the obligor.

- **Minimal invoice:** `issuer`, `amount`, `currency`. Everything else is optional.
- **Retroactive issue is allowed.** An invoice may be issued before, at, or after payment, with no time limit. Reducers derive a `retroactive` flag when the invoice's anchor time is later than the earliest attached payment.
- **Linking payments.** The primary link is made by the payer: a `PaymentRecorded` with a `settles` ref to the obligation event. It is also an implicit `ObligationAccepted` by the payer. When payment comes first, the obligee links afterwards with a `settledBy` ref from the invoice to the payment. A link is valid only if the payment's payee is the obligee or an address or account the obligee declared in `settlementPreference`. A payment attaches to at most one obligation. A second claim flags both as `conflict`, and the payer's link wins. Reducers expose who made each link (`payer`, `obligee` or `both`).
- **An obligee-only link is a single party's assertion.** Interpreters SHOULD NOT count it as commercial revenue unless the payer corroborates it or the verifier's policy accepts an observed settlement (see threat model).
- **Cancellation** is valid only if no payment is attached and the obligation has not been accepted. Afterwards use `CreditNoteIssued`.
- **Overdue** is derived from the due date and the verifier's clock, never recorded.
- Amounts outstanding are derived by `14-reducers.md`. Overpayment is flagged, not rejected.

## Agreements

An agreement is context for obligations: rent, tuition, supply, employment, any terms.

- `AgreementRecorded` is signed by one party and states the parties, kind, terms and `effectiveFrom`.
- `AgreementAccepted` from the other party makes it active. Until then it is `proposed`.
- An amendment is a new `AgreementRecorded` with a `supersedes` ref. It takes effect only when the other party accepts it.
- `AgreementTerminated` ends an agreement on a stated date with a reason code. It does not delete anything.
- An obligation can cite its agreement with an `under` ref.

## Loans

`Originated -> Active -> (Delinquent) -> (Defaulted) -> Closed`. Delinquent is derived from the schedule and missing `RepaymentRecorded` events. `DelinquencyNoticed` asserts the claim `loan.delinquent`, and `DefaultDeclared` asserts `loan.defaulted`.

`DefaultDeclared` is **established** only if all hold:
1. A `DelinquencyNoticed` event exists for the missed instalment.
2. The cure period in the loan terms has elapsed.
3. No open dispute concerns the loan or those instalments.
4. The borrower received the notice (acknowledged, or delivery proof).

Otherwise reducers mark it `unestablished`. This restricts when an adverse declaration counts. It does not require anyone to publish anything. `LoanClosed` reasons: `repaid`, `settled`, `written_off`.

## Claims, evidence and derived status

Evidence is never required. It is recorded against claims (`13-claims-and-evidence.md`) and interpreted by deterministic reducers (`14-reducers.md`). There are no event-level grades. Nothing is deleted: superseded, corrected and annulled events stay retrievable with the reason attached.
