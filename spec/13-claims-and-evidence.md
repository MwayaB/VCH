# 13. Claims and evidence

Status: draft. This replaces the single E0 to E3 grade with evidence recorded per claim. Once adopted, it supersedes the grade tables in `01-events.md`, `03-signing-anchoring.md`, `11-settlement-methods.md` and `12-receipts.md`.

## Why

One scale cannot describe different things. A single obligation involves several claims: that it exists, that the other party accepted it, that the counter-performance was completed, that value moved, that a tax authority registered a document. Each is supported by different evidence from different parties. A grade on the event hides which claim is supported, and by what.

## Five separate concerns

| Concern | What it is | Created by | Changes? |
|---|---|---|---|
| Commercial assertion | A signed claim by a party: this invoice was issued, I accept it, I paid | The asserting party (the existing events) | Never. Append-only |
| Evidence | Something that exists and relates to a claim: a receipt copy, a QR payload, a chain reference, an operator record | Whoever holds or captures it | Never, but more can be attached later |
| Observation | "At time T, by this procedure, I checked this evidence and saw this result" | An observer who is not the asserting party | Superseded by later observations |
| Identity binding | A credential tying a DID to a legal identifier, such as a tax ID | An attester (a registry or identity provider) | Revocable |
| Authorisation | The holder's permission for a named verifier: scope, purpose, duration | The holder | Revocable |

Each concern is created by a different party and changes independently, which is why they cannot be merged into one grade.

## Obligations and roles

Most commercial and financial claims concern an **obligation**: one party owes another a sum of money, in exchange for something else.

- The **obligor** owes the money and receives the counter-performance.
- The **obligee** is owed the money and owes the counter-performance.
- The **asserter** is whichever party states the obligation. It is not always the obligee.

| Domain | Obligation | Obligee | Obligor | Counter-performance | Asserter |
|---|---|---|---|---|---|
| Commerce | Invoice | Seller | Buyer | Goods or services delivered | Obligee |
| Employment | Pay statement | Employee | Employer | Work performed | Obligor |
| Rent | Rent due | Landlord | Tenant | Housing provided | Obligee |
| Tuition | Fee | School | Parent or student | Teaching | Obligee |
| Loan | Instalment | Lender | Borrower | Funds advanced earlier | Obligee |

The core claims are role-neutral, so the same vocabulary covers all of these. Profiles add domain names and extra claims.

## Claims

A closed core vocabulary. Extensions use namespaced names.

| Claim | Meaning | Asserted by |
|---|---|---|
| `obligation.asserted` | An obligation exists: the obligor owes the obligee an amount on stated terms | The asserter named in the event |
| `obligation.accepted` | The counterparty to the asserter accepts the obligation as stated | The counterparty |
| `performance.completed` | The obligee's counter-performance was completed: goods delivered, services rendered, work performed, housing provided | The obligee. The obligor may corroborate |
| `payment.settled` | Value moved from the payer to the payee | The payer (`PaymentRecorded`) and the payee (`PaymentConfirmed`) |
| `fiscal.registered` | A tax authority registered a fiscal document with these details | Either party, by citing evidence |

A rejection is recorded as the counterparty's contradiction of `obligation.asserted`, not as a separate claim. One event may carry several claims. A claim nobody asserts has no status.

**What `fiscal.registered` is not.** A tax authority's validation supports only fiscal registration. It is not proof that the obligation exists, was accepted, was performed or was paid.

### Events and the claims they assert

| Event | Claim | Asserter's role |
|---|---|---|
| `InvoiceIssued` | `obligation.asserted` | Obligee |
| `InvoiceAccepted` | `obligation.accepted` | Obligor |
| `InvoiceRejected` | Contradicts `obligation.asserted` | Obligor |
| `PayStatementIssued` (employment profile) | `obligation.asserted` | Obligor |
| `PayStatementAcknowledged` (employment profile) | `obligation.accepted` | Obligee |
| `LoanOriginated` | `obligation.asserted` | Obligee |
| `PaymentRecorded` | `payment.settled` | Payer |
| `PaymentConfirmed` | `payment.settled` | Payee |
| `RepaymentRecorded` | `payment.settled` | Per the loan profile |

An event that asserts an obligation is an **obligation event**. `settles` refs point at obligation events. Credit notes and refunds are new assertions that reduce what is owed. Reducers derive the amount outstanding from them.

### Profiles

A profile may show the core claims under domain names (a commerce profile can display `obligation.asserted` as "invoiced") and may add namespaced claims, such as `employment.active` or `pay.accrued`. Verification reports always use the core names, so a verifier can read any domain's report.

## Evidence

Evidence is recorded with an `EvidenceRecorded` event, by any party, at any time, against a specific claim:

```json
{
  "claim": { "event": "urn:vch:evt:sha256:...", "name": "fiscal.registered" },
  "kind": "fiscal-receipt-copy",
  "source": { "heldBy": "payer", "capturedAt": "2026-12-08T09:30:00Z" },
  "item": { "scheme": "mra-eis", "number": "...", "qrPayload": "<verbatim>", "origin": "online" },
  "documents": [{ "cid": "...", "commit": "sha256:..." }]
}
```

- `kind` is defined by a profile: `document`, `fiscal-receipt-copy`, `chain-ref`, `operator-record`, `attestation`, and so on.
- `source` says who held or captured it. A payer's copy and an issuer's copy are different evidence of the same receipt.
- Raw artefacts (a QR payload, a document) are kept verbatim and committed. Evidence is never graded. It is attached.
- `EvidenceRecorded` replaces `EvidenceSubmitted`. Dispute evidence is evidence attached to the claims in dispute.

## Observations

An observation records that someone checked evidence:

```json
{
  "target": { "event": "urn:vch:evt:sha256:...", "claim": "fiscal.registered", "evidence": "urn:vch:evt:sha256:..." },
  "procedure": "mra-eis/lookup",
  "observedAt": "2026-12-08T10:00:00Z",
  "result": "confirmed",
  "matched": ["issuerTin", "amount", "date"],
  "mismatched": [],
  "response": { "commit": "sha256:..." }
}
```

- `result` is one of `confirmed`, `mismatch`, `not-found`, `cancelled`, `unreachable`.
- `procedure` is defined by a profile and says exactly what was checked and how.
- **The observer is not the asserting party.** An issuer checking its own receipt makes an assertion, not an observation. Which observers count is the verifier's trust decision.
- An observation is true at the time it was made. Authority records can change, for example by cancellation or a credit note, so a later observation can supersede or contradict an earlier one.
- An observation is either an `ObservationRecorded` event in the observer's stream (portable, anchorable, auditable) or an entry in a verifier's own verification report (local). A verifier may re-observe at verification time and set its own freshness requirement.
- Holders could present a favourable observation and omit a later negative one. Freshness requirements and re-observation are the defence.

## Identity bindings

A receipt identifies a taxpayer by tax ID. The event's issuer is a DID. A binding connects them: an `IdentityAttested` credential carrying a claim like `{ "bind": "tax-id", "scheme": "mra-tin", "commit": "sha256:..." }` for the DID, from an attester the verifier trusts.

Without a binding, a receipt is a bearer document. It supports "a fiscal document with these details exists", not "this issuer registered it". A verifier credits `fiscal.registered` to an issuer only when a binding links the issuer's DID to the document's tax ID.

## Authorisations

A holder grants a verifier standing access with `AuthorisationGranted`, and withdraws it with `AuthorisationRevoked`. Both go in the holder's private stream.

```json
{
  "verifier": "did:web:bureau.example",
  "scope": { "claims": ["payment.settled", "fiscal.registered"], "from": "2026-01-01", "to": "2026-12-31", "eventFamilies": ["invoice", "payment"] },
  "purpose": "SME credit assessment",
  "validUntil": "2027-06-30T00:00:00Z"
}
```

A verifier presents the authorisation reference with each request. Revocation stops future presentations. It cannot recall what was already disclosed. There is no central consent registry.

## Claim status

Verification reports claim status, not a grade. For each claim:

```json
{
  "claim": "payment.settled",
  "assertedBy": [{ "party": "did:pkh:...", "event": "urn:vch:evt:sha256:..." }],
  "corroboratedBy": [{ "party": "did:web:shop.example", "event": "urn:vch:evt:sha256:..." }],
  "evidence": [{ "kind": "chain-ref", "event": "urn:vch:evt:sha256:..." }],
  "observations": [{ "procedure": "evm/tx-check", "observedAt": "2026-12-08T10:00:00Z", "result": "confirmed" }],
  "contradictedBy": [],
  "disputed": false
}
```

The fields are facts, not a ranking. A verifier or bureau applies its own acceptance policy to them. No letter, no score.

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

VCH defines formats and verification procedures. It operates no registry, verification service, score or storage. Hosts, attesters and verifiers, including a licensed credit reference bureau, are separate parties. A bureau interprets claim status under its own regulator's rules. VCH does not decide what is eligible for credit assessment.

## Migration from grades

| Old grade | Now |
|---|---|
| E0 | The claim is asserted by one party |
| E1 | The claim is corroborated by another party |
| E2 | The claim has evidence and a confirming observation, for example the verifier's own check of a chain transaction |
| E3 | The claim has a confirming observation by an independent observer |

The grade tables in other files become observation procedures: what each check confirms and what it cannot.

## Open questions

- Whether observations are events in the observer's stream, credentials only, or both.
- Whether one event may carry several claims and evidence, or each claim is its own event.
- Authorisation for events that name other parties: whose consent covers an invoice that names both issuer and payer.
- Who qualifies as an observer, and whether the spec should name any default.
- Freshness defaults for observations of mutable authority records.
- The claim vocabulary for loans.
