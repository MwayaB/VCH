# 13. Claims and evidence

Normative. This is the evidence model. It replaces the event-level E0 to E3 grades, which no longer exist anywhere in the spec. Evidence is recorded per claim. Verifiers interpret it under their own policy (`14-reducers.md`).

## Why

One scale cannot describe different things. A single obligation involves several claims: that it exists, that the other party accepted it, that the counter-performance was completed, that value moved, that a tax authority registered a document. Each is supported by different evidence from different parties. A grade on the event hides which claim is supported, and by what.

## Five separate concerns

| Concern | What it is | Created by | Changes? |
|---|---|---|---|
| Commercial assertion | A signed claim by a party: this invoice was issued, I accept it, I paid | The asserting party (the events in `01-events.md`) | Never. Append-only |
| Evidence | Something that exists and relates to a claim: a receipt copy, a QR payload, a chain reference, an operator record | Whoever holds or captures it | Never, but more can be attached later |
| Observation | "At time T, by this procedure, I checked this evidence and saw this result" | An observer who is not the asserting party | Superseded by later observations |
| Identity binding | A credential tying a DID to a legal identifier, such as a tax ID | An attester (a registry, KYC provider or host) | Revocable |
| Authorisation | The holder's permission for a named verifier: scope, purpose, duration | The holder | Revocable |

Each concern is created by a different party and changes independently, which is why they cannot be merged into one grade. Payload shapes are in `02-schemas.md`. Reducer behaviour is in `14-reducers.md`.

## Obligations and roles

Most commercial and financial claims concern an **obligation**: one party owes another a sum of money, in exchange for something else.

- The **obligor** owes the money and receives the counter-performance.
- The **obligee** is owed the money and owes the counter-performance.
- The **asserter** is whichever party states the obligation. It is not always the obligee.

| Domain | Obligation | Obligee | Obligor | Counter-performance | Asserter |
|---|---|---|---|---|---|
| Commerce | Invoice | Seller | Buyer | Goods or services delivered | Obligee |
| Employment (profile) | Pay statement | Employee | Employer | Work performed | Obligor |
| Rent | Rent due | Landlord | Tenant | Housing provided | Obligee |
| Tuition | Fee | School | Parent or student | Teaching | Obligee |
| Loan | Instalment | Lender | Borrower | Funds advanced earlier | Obligee |

The core claims are role-neutral, so the same vocabulary covers all of these. Profiles add domain names and extra claims.

## Claims

A closed core vocabulary. Extensions use namespaced names.

| Claim | Meaning | Attaches to |
|---|---|---|
| `obligation.asserted` | An obligation exists: the obligor owes the obligee an amount on stated terms | Obligation events |
| `obligation.accepted` | The counterparty to the asserter accepts the obligation as stated | Obligation events |
| `performance.completed` | The obligee's counter-performance was completed: goods delivered, services rendered, work performed, housing provided | Obligation events |
| `payment.settled` | Value moved from the payer to the payee | `PaymentRecorded`, `RepaymentRecorded`, `RefundIssued` |
| `fiscal.registered` | A tax authority registered a fiscal document with these details | Obligation events and payment events |
| `loan.delinquent` | The lender asserts an instalment is overdue | `LoanOriginated` |
| `loan.defaulted` | The lender declares default | `LoanOriginated` |

**Asserted and observed claims.** Most claims are asserted: a party signs an event that states them. `fiscal.registered` is never asserted by a party. It exists only as evidence plus observations. A claim nobody asserts and nobody evidences has no status.

**What `fiscal.registered` is not.** A tax authority's validation supports only fiscal registration. It is not proof that the obligation exists, was accepted, was performed or was paid.

### Events and the claims they assert

| Event | Claim | Asserter's role |
|---|---|---|
| `InvoiceIssued` | `obligation.asserted` | Obligee |
| `LoanOriginated`, `LoanRestructured` | `obligation.asserted` | Obligee |
| Profile obligation events (for example `org.vch.employment/PayStatementIssued`) | `obligation.asserted` | As the profile declares |
| `ObligationAccepted` | `obligation.accepted` | Obligation's counterparty |
| `ObligationRejected` | Contradicts `obligation.asserted` | Obligation's counterparty |
| `PaymentRecorded` with a `settles` ref | `obligation.accepted` (implicit) and `payment.settled` | Payer |
| `PaymentRecorded` without a `settles` ref | `payment.settled` | Payer |
| `PaymentConfirmed` | `payment.settled` | Payee |
| `ReceiptAsserted` | `payment.settled` | Payee |
| `RepaymentRecorded` | `payment.settled` | Whoever signs, payer or payee |
| `RefundIssued` | `payment.settled` (reverse direction) | Payee of the original |
| `PerformanceRecorded` | `performance.completed` | The signer's role: the obligee asserts, the obligor corroborates |
| `DelinquencyNoticed` | `loan.delinquent` | Lender |
| `DefaultDeclared` | `loan.defaulted` | Lender |
| `EvidenceRecorded`, `ObservationRecorded` | None. They attach evidence or record a check | Not applicable |

An event that asserts an obligation is an **obligation event**. `settles` refs point at obligation events. Credit notes and refunds are new assertions that reduce what is owed, and reducers derive the amount outstanding from them. A rejection is the counterparty's contradiction of `obligation.asserted`, not a separate claim.

### Profiles

A profile may show the core claims under domain names (a commerce profile can display `obligation.asserted` as "invoiced") and may add namespaced claims, such as `employment.active` or `pay.accrued`. Verification reports always use the core names, so a verifier can read any domain's report.

## Evidence

Evidence is recorded with an `EvidenceRecorded` event, by any party, at any time, against a specific event and claim. `kind` is defined by a profile. `source.heldBy` says who held or captured the item: a payer's copy and an issuer's copy are different evidence of the same receipt. Raw artefacts (a QR payload, a document) are kept verbatim and committed. Evidence is never graded. It is attached.

## Observations

An observation records that someone checked evidence by a stated procedure.

- The observer is not the asserting party. An issuer checking its own receipt makes an assertion, not an observation. Which observers count is the verifier's trust decision.
- An observation is true at the time it was made. Authority records can change, for example by cancellation or a credit note, so a later observation can supersede or contradict an earlier one.
- An observation is either an `ObservationRecorded` event in the observer's stream (portable, anchorable, auditable) or an entry in a verifier's own report (local). A verifier may re-observe at verification time and set its own freshness requirement.
- Holders could present a favourable observation and omit a later negative one. Freshness requirements and re-observation are the defence.

## Identity bindings

A receipt identifies a taxpayer by tax ID. The event's issuer is a DID. A binding connects them: a `LegalEntity` or `PersonIdentity` credential (`04-identity.md`) carrying a `taxId` claim for the DID, from an attester the verifier trusts. Without a binding, a receipt is a bearer document. It supports "a fiscal document with these details exists", not "this issuer registered it". A verifier credits `fiscal.registered` to an issuer only when its policy's `requireBindings` is satisfied.

## Authorisations

A holder grants a verifier standing access with `AuthorisationGranted` and withdraws it with `AuthorisationRevoked`, both in the holder's stream. They are different from the other two ways a verifier may come to read something: key wrapping (a subject's own technical access to content) and a per-request response (`06-privacy.md`). There is no central consent registry. A party that enforces an authorisation, or records observations on a holder's behalf, must be able to read the events involved. The holder grants that by wrapping event keys to it (`06-privacy.md`).

## Claim status

Verification reports claim status, not a grade (`14-reducers.md`). The fields are facts, not a ranking. A verifier or bureau applies its own acceptance policy to them. No letter, no score.

## Worked examples

A commerce invoice:

```
invoice INV-142
  obligation.asserted    asserted by the obligee (the seller), signed, anchored
  obligation.accepted    asserted by the obligor (the buyer), signed
  fiscal.registered      evidence: buyer's copy of the receipt, QR payload verbatim
                         observation: authority lookup by attester X, confirmed, fields match
                         needs: the seller's DID bound to the receipt's tax ID
  performance.completed  no assertion, no evidence
  payment.settled        asserted by the buyer; evidence: chain reference;
                         observation: verifier's own chain check, confirmed
```

A pay statement (employment profile):

```
pay statement, March
  obligation.asserted    asserted by the obligor (the employer), signed
  obligation.accepted    asserted by the obligee (the employee)
  performance.completed  no assertion
  payment.settled        asserted by the employer; evidence: bank reference;
                         observation: attested statement import
```

## Neutrality

VCH defines formats and verification procedures. It operates no registry, verification service, score or storage (`00-overview.md`). A bureau interprets claim status under its own regulator's rules.

## Migration from grades

| Old grade | Now |
|---|---|
| E0 | The claim is asserted by one party |
| E1 | The claim is corroborated by another party |
| E2 | The claim has evidence and a confirming observation, for example the verifier's own check of a chain transaction |
| E3 | The claim has a confirming observation by an independent observer |

Grade tables in the settlement and receipt profiles became observation procedures: what each check confirms and what it cannot.
