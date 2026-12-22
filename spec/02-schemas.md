# 02. Canonical schemas

Normative field lists and examples. The JSON Schemas in `schemas/` are the machine-readable form of this file and MUST match it. If they differ, fix both in the same change.

Conventions: amounts are decimal strings, never floats. Currency is an ISO 4217 code or a CAIP-19 asset id. Times are RFC 3339. Dates are ISO 8601 calendar dates. Ids are `urn:vch:evt:sha256:<hex>`. Unknown payload fields are ignored by readers and covered by the digests like any other field.

## Envelope

```json
{
  "vch": "0.1",
  "id": "urn:vch:evt:sha256:9f2c...",
  "type": "InvoiceIssued",
  "stream": "did:web:shop.example",
  "seq": 42,
  "prev": "urn:vch:evt:sha256:77ab...",
  "signer": "did:web:shop.example#key-1",
  "subjects": ["did:web:shop.example", "did:pkh:eip155:100:0xBuyer..."],
  "refs": [],
  "claimedAt": "2026-12-07T09:00:00Z",
  "payloadCommitment": {
    "digests": ["sha256:0a1b...", "sha256:2c3d...", "sha256:4e5f...", "sha256:6071...", "sha256:8293...", "sha256:a4b5...", "sha256:c6d7...", "sha256:e8f9..."]
  },
  "proofs": [
    { "alg": "EdDSA", "kid": "did:web:shop.example#key-1", "jws": "eyJ..." }
  ]
}
```

`payloadCommitment.digests` are SD-JWT-style: each is SHA-256 of `base64url(JSON([salt, name, value]))`. The holder reveals chosen `[salt, name, value]` triples. Public events, meant to be public, may use `payload` instead and need not be sealed. Every sealed event uses `payloadCommitment`, with the padding rules in `16-sealing-and-delivery.md`: a power-of-two count of digests of at least 8, with decoys, sorted ascending. A `ref` is `{ "rel": "<rel>", "id": "<event id>" }`.

A proof is `{ "alg", "kid", "jws" }` for `EdDSA` and `ES256K`, where `jws` is a compact JWS with a detached payload. For the EIP-712 wallet suite it is `{ "alg": "EIP712", "kid", "sig" }`, where `sig` is the `0x`-prefixed hex signature. An event with `seq` 0 has no `prev`. A core event type may carry only the `rel` values listed for it, each at most once, except `settledBy` on an invoice, which may repeat. Namespaced extension types may use any `rel`.

Sealed events, wraps, delivery messages and receipts, and key-agreement statements are defined, with examples, in `16-sealing-and-delivery.md`. Their schemas are in `schemas/`.

## Payloads by event type

"Required" fields MUST be present. "Refs" lists the required `rel` and the event type it points at.

| Event | Signer | Required | Optional | Refs |
|---|---|---|---|---|
| `AgreementRecorded` | Either party | `parties`, `kind`, `effectiveFrom` | `terms`, `effectiveUntil`, `documents`, `disputeTerms` | `supersedes` (optional) |
| `AgreementAccepted` | The other party | none | `note` | `acknowledges` the agreement |
| `AgreementTerminated` | Either party | `effectiveOn`, `reason` | `note` | `terminates` the agreement |
| `InvoiceIssued` | Issuer (obligee) | `issuer`, `amount`, `currency` | `invoiceNo`, `recipient`, `lines`, `issueDate`, `terms`, `related`, `documents`, `disputeTerms`, `settlementPreference` | `under` (optional), `settledBy` (optional) |
| `ObligationAccepted` | The counterparty of the asserter | none | `note` | `acknowledges` an obligation event |
| `ObligationRejected` | The counterparty of the asserter | none | `reason` | `rejects` an obligation event |
| `InvoiceCancelled` | Issuer | none | `reason` | `about` the invoice |
| `CreditNoteIssued` | Issuer | `amount`, `currency` | `reason`, `documents` | `about` the invoice |
| `PerformanceRecorded` | Either party | none | `description`, `completedOn`, `documents` | `about` an obligation event |
| `PaymentRecorded` | Payer | `payer`, `payee`, `amount`, `currency`, `settlement` | `purpose`, `documents` | `settles` an obligation event (optional) |
| `ReceiptAsserted` | Payee | `payee`, `amount`, `currency`, `settlement` (`cash` only), `receivedAt` | `payer` | `settles` the obligation. A `PaymentRecorded` may `acknowledges` it |
| `PaymentConfirmed` | Payee | none | `receivedAt`, `note` | `acknowledges` the payment |
| `RefundIssued` | Payee of the original payment | `amount`, `currency`, `settlement` | `reason` | `about` the original payment |
| `LoanOriginated` | Lender (obligee) | `lender`, `borrower`, `principal`, `currency`, `schedule`, `cureDays` | `interest`, `disputeTerms`, `documents` | `under` (optional) |
| `RepaymentRecorded` | Borrower or lender | `payer`, `payee`, `amount`, `currency`, `settlement` | `instalment` | `settles` the loan |
| `DelinquencyNoticed` | Lender | `instalments`, `noticedOn` | `delivery` | `about` the loan |
| `DefaultDeclared` | Lender | `instalments`, `declaredOn` | `basis` | `about` the loan |
| `LoanRestructured` | Lender | `schedule`, `effectiveFrom` | `note` | `supersedes` the loan or an earlier restructuring |
| `LoanClosed` | Lender | `reason` | `note` | `about` the loan |
| `EvidenceRecorded` | Any party | `claim`, `kind`, `source`, `item` | `documents` | `evidences` the target event |
| `ObservationRecorded` | Observer | `claim`, `procedure`, `observedAt`, `result` | `matched`, `mismatched`, `evidence`, `response` | `observes` the target event |
| `IdentityAttested` | Attester | `credentialType`, `credentialDigest`, `subject`, `validFrom`, `validUntil`, `status` | `assurance` | none |
| `AttestationRevoked` | Attester or delegator | `effectiveFrom`, `reason` | `note` | `revokes` an `IdentityAttested` or `AuthorityDelegated` event |
| `WalletOwnershipProven` | Subject | `did`, `audience`, `nonce`, `expiresAt` | none | none |
| `IdentityLinked` | One of the two DIDs | `a`, `b`, `relation`, `counterProof` | none | none |
| `KeyRotated` | Stream owner, or a recovery set | `fromKey`, `toKey`, `effectiveFrom`, `mode` | `grace`, `approvals`, `timeLock` | none |
| `AuthorityDelegated` | Delegator | `delegate`, `role`, `scope`, `validFrom`, `validUntil` | `maxDepth`, `note` | `supersedes` (optional) |
| `AuthorisationGranted` | Holder | `verifier`, `scope`, `purpose`, `validUntil` | `validFrom`, `renewal` | none |
| `AuthorisationRevoked` | Holder | `effectiveFrom` | `note` | `revokes` the grant |
| `DisputeOpened` | A subject, or the signer | `kind` | `claim`, `statement`, `requestedRemedy`, `resolverPreference` | `disputes` the target event |
| `DisputeResponded` | The respondent | `statement` | none | `about` the dispute |
| `DisputeResolved` | Resolver | `outcome`, `effects`, `authorityCredential` | `decisionDocCommitment`, `appealWindowDays` | `resolves` the dispute |
| `AppealFiled` | A party | `grounds` | none | `appeals` the resolution |
| `DisputeWithdrawn` | The opener | none | `note` | `about` the dispute |
| `CorrectionIssued` | The original signer | `fields`, `reason` | none | `supersedes` the corrected event |
| `SubjectStatementAdded` | A subject | `statement` | none | `about` the event |
| `StreamCheckpoint` | Stream owner | `stream`, `seq`, `head` | none | none |

`claim` values are from the core vocabulary or a namespaced extension (`13-claims-and-evidence.md`). `kind`, `procedure` and `reason` values come from profiles or the code lists in the relevant spec file.

## Field types fixed by the schemas

The table above leaves some field types open. The schemas fix them:

- `parties` in `AgreementRecorded`: at least two entries, each with a `role` and either a `did` or an `account` reference.
- `recipient` in `InvoiceIssued`: an object with optional `did`, `account` and `hint`. `related` is a list of event ids.
- `interest` in `LoanOriginated` and `delivery` in `DelinquencyNoticed` are free-form objects, until a loan profile defines them.
- `instalment` and `instalments` are zero-based integers into the schedule.
- `resolverPreference` is a list of DIDs. `authorityCredential` is a compact SD-JWT VC string.
- `scope` in `AuthorityDelegated`: optional `eventTypes`, `maxAmount`, `currency`, `counterparties`. In `AuthorisationGranted`: optional `claims`, `eventFamilies`, `from`, `to`.
- `renewal`, `statement`, `reason` (where free) and `note` are strings.
- `RecordCorrected` requires a `setAmount` or `unlink` effect. `Dismissed` requires an empty `effects` list.

## InvoiceIssued: minimal

```json
{ "issuer": "did:web:shop.example", "amount": "12.00", "currency": "MWK" }
```

## InvoiceIssued: full (all optional beyond the minimum)

```json
{
  "invoiceNo": "INV-2026-0142",
  "issuer": "did:web:shop.example",
  "recipient": { "did": "did:pkh:eip155:100:0xBuyer...", "hint": "optional label" },
  "currency": "MWK",
  "amount": "125500.00",
  "lines": [{ "desc": "Maize flour 50kg", "qty": "5", "unitPrice": "25100.00" }],
  "issueDate": "2026-12-07",
  "terms": { "net": 14, "dueDate": "2026-12-21" },
  "related": [],
  "documents": [
    {
      "cid": "bafy...",
      "commit": "sha256:...",
      "mediaType": "application/pdf",
      "bytes": 48211
    }
  ],
  "disputeTerms": { "resolvers": ["did:web:adr.example"] },
  "settlementPreference": [
    { "method": "eip155:100", "asset": "eip155:100/erc20:0x...", "payTo": "0xShop..." },
    { "method": "mobile-money/airtel-mw", "payTo": "<issuer account>" }
  ]
}
```

`documents[].cid` locates the ciphertext by content. `documents[].commit` is `SHA-256(salt || plaintext)` so it cannot be guessed from the digest, and lets the holder prove which plaintext the event committed to. `documents` is an ordinary payload field and can be hidden or revealed independently. No field in a payload is a URL a verifier needs.

`settlementPreference` lists the issuer's accepted ways to pay. Each entry has a `method` (a chain id or a rail id, see `03-signing-anchoring.md`), an optional `asset`, and `payTo`. A payer may use any listed method. The issuer accepts each listed method at par with the invoice currency, so a kwacha token listed on an MWK invoice counts as MWK. Settling at any other rate needs a conversion record, which v0.1 does not define.

## PaymentRecorded

```json
{
  "payer": "did:pkh:eip155:100:0xBuyer...",
  "payee": "did:web:shop.example",
  "amount": "125500.00",
  "currency": "eip155:100/erc20:0x...",
  "settlement": {
    "method": "eip155:100",
    "ref": { "txHash": "0x...", "logIndex": 3 }
  },
  "purpose": "optional self-declared tag"
}
```

With an obligation, the envelope carries `refs: [{ "rel": "settles", "id": "<obligation event id>" }]`. Without one, `refs` is empty. `settlement` is `{ method, ref }` and nothing else. Evidence for a settlement is recorded separately with `EvidenceRecorded` against the claim `payment.settled`. `logIndex` is present for token transfers and omitted for native-asset transfers (for example xDAI on Gnosis Chain), where the verifier checks the transaction's `from`, `to` and `value` instead. `method` is a CAIP-2 chain id or a namespaced rail id. The core treats them the same way: the method's profile defines `ref` and how a verifier checks it (`11-settlement-methods.md`).

**Parties.** `payer` and `payee` are each a DID, or an account reference for methods where parties have no DID:

```json
{ "account": { "method": "mobile-money/airtel-mw", "commit": "sha256:..." } }
```

`commit` is a salted commitment to the normalised account identifier. The salt is shared only with a verifier who needs it. An unsalted hash is not enough, since phone numbers are easy to enumerate.

**A payment with no public ledger.** The same shape, with a rail method:

```json
{
  "payer": { "account": { "method": "mobile-money/airtel-mw", "commit": "sha256:..." } },
  "payee": "did:web:shop.example",
  "amount": "12000.00",
  "currency": "MWK",
  "settlement": {
    "method": "mobile-money/airtel-mw",
    "ref": { "reference": "..." }
  }
}
```

## LoanOriginated (essentials)

`lender`, `borrower`, `principal`, `currency`, `schedule` (list of `{ due, amount }`), `cureDays`, optional `interest`, `disputeTerms`.

## AgreementRecorded

```json
{
  "parties": [
    { "role": "landlord", "did": "did:web:landlord.example" },
    { "role": "tenant", "did": "did:pkh:eip155:100:0xTenant..." }
  ],
  "kind": "rental",
  "effectiveFrom": "2027-01-01",
  "effectiveUntil": "2027-12-31",
  "terms": { "rent": "150000.00", "currency": "MWK", "period": "month" }
}
```

`kind` is free text or a namespaced profile value. `AgreementTerminated.reason` is one of `expired`, `mutual`, `breach`, `other`.

## EvidenceRecorded

```json
{
  "claim": "fiscal.registered",
  "kind": "fiscal-receipt-copy",
  "source": { "heldBy": "did:pkh:eip155:100:0xBuyer...", "capturedAt": "2026-12-08T09:30:00Z" },
  "item": { "scheme": "mra-eis", "number": "...", "qrPayload": "<verbatim>", "origin": "online" },
  "documents": [{ "cid": "bafy...", "commit": "sha256:..." }]
}
```

Refs: `[{ "rel": "evidences", "id": "<target event id>" }]`. `kind` is defined by a profile (`document`, `fiscal-receipt-copy`, `chain-ref`, `operator-record`, `attestation`...). `source.heldBy` is the DID of whoever held or captured the item. Raw artefacts are kept verbatim and committed.

## ObservationRecorded

```json
{
  "claim": "fiscal.registered",
  "procedure": "mra-eis/lookup",
  "observedAt": "2026-12-08T10:00:00Z",
  "result": "confirmed",
  "matched": ["issuerTin", "amount", "date"],
  "mismatched": [],
  "evidence": "urn:vch:evt:sha256:...",
  "response": { "commit": "sha256:..." }
}
```

Refs: `[{ "rel": "observes", "id": "<target event id>" }]`. `result` is one of `confirmed`, `mismatch`, `not-found`, `cancelled`, `unreachable`. `evidence` optionally names the `EvidenceRecorded` event that was checked. `response.commit` commits to the raw response the observer saw.

## Identity and authority

```json
{
  "credentialType": "LegalEntity",
  "credentialDigest": "sha256:...",
  "subject": "did:web:shop.example",
  "assurance": "A2",
  "validFrom": "2026-12-01T00:00:00Z",
  "validUntil": "2027-12-01T00:00:00Z",
  "status": { "list": "https://kyc.example/status/7", "index": 412 }
}
```

That is an `IdentityAttested` payload. It carries a digest of the credential and a status pointer, never personal data. `AttestationRevoked` carries `effectiveFrom`, `reason` (`superseded`, `holder-request`, `administrative`, `compromised`, `issued-in-error`) and optional `note`.

`AuthorityDelegated`:

```json
{
  "delegate": "did:key:z6Mk...#key-1",
  "role": "representative",
  "scope": { "eventTypes": ["InvoiceIssued", "CreditNoteIssued"], "maxAmount": "5000000.00", "currency": "MWK" },
  "validFrom": "2026-12-01T00:00:00Z",
  "validUntil": "2027-06-01T00:00:00Z",
  "maxDepth": 0
}
```

`role` is `signer`, `representative`, `recovery` or `custodian`. `maxDepth` is how many further delegations the delegate may make (0 means none).

`KeyRotated`:

```json
{
  "fromKey": "did:web:shop.example#key-1",
  "toKey": "did:web:shop.example#key-2",
  "effectiveFrom": "2026-12-09T00:00:00Z",
  "mode": "self",
  "grace": "PT0S"
}
```

`mode` is `self` (signed by the old key) or `recovery` (signed by the recovery set named in an `AuthorityDelegated` with role `recovery`, with `approvals` and optional `timeLock`). `grace` is an ISO 8601 duration during which events signed by the old key and anchored late are still accepted.

`IdentityLinked`: `{ "a": "<did>", "b": "<did>", "relation": "same-controller" | "succession", "counterProof": { "kid": "<b key>", "jws": "..." } }`. The envelope is signed by `a`. `counterProof` is `b`'s signature over the canonical link statement.

## Authorisations

```json
{
  "verifier": "did:web:bureau.example",
  "scope": { "claims": ["payment.settled", "fiscal.registered"], "eventFamilies": ["invoice", "payment"], "from": "2026-01-01", "to": "2026-12-31" },
  "purpose": "SME credit assessment",
  "validFrom": "2026-12-09T00:00:00Z",
  "validUntil": "2027-06-30T00:00:00Z",
  "renewal": "on-request"
}
```

That is an `AuthorisationGranted` payload. `subjects` is the holder and the verifier. `AuthorisationRevoked` has `refs: [{ "rel": "revokes", "id": "<grant id>" }]` and `effectiveFrom`. A revocation is never retroactive.

## Disputes

`DisputeOpened.kind` is one of `accuracy`, `amount`, `authenticity`, `unauthorised`, `identity_theft`, `other`. `DisputeResolved.outcome` is one of `RecordUpheld`, `RecordCorrected`, `RecordAnnulled`, `SettledByParties`, `Dismissed`. `effects` is a list from the closed vocabulary in `05-disputes.md`:

```json
{
  "outcome": "RecordCorrected",
  "effects": [ { "action": "setAmount", "target": "urn:vch:evt:sha256:...", "amount": "100.00" } ],
  "authorityCredential": "eyJ...",
  "appealWindowDays": 14
}
```

## Full-disclosure profile messages

These are request and response messages for the profile in `06-privacy.md`. They are not events. They are not added to any stream and not anchored.

### Request (verifier to holder)

```json
{
  "vchProfile": "full-disclosure/0.1",
  "verifier": "did:web:lender.example",
  "nonce": "b7c1e9...",
  "purpose": "Underwriting for loan application 1042",
  "scope": {
    "from": "2025-12-01",
    "to": "2026-12-07",
    "eventFamilies": ["invoice", "payment", "loan"]
  },
  "requires": {
    "didControl": true,
    "enumerationAttestation": {
      "acceptedIssuers": ["did:web:idp.example"],
      "minAssurance": "A2"
    }
  },
  "authorisation": null,
  "delivery": { "method": "presentation" },
  "expiresAt": "2026-12-14T00:00:00Z",
  "proofs": [{ "alg": "EdDSA", "kid": "did:web:lender.example#key-1", "jws": "eyJ..." }]
}
```

- `purpose`, `scope` and `expiresAt` are required. The holder's software shows them before the holder agrees.
- `authorisation` is `null`, or the id of an `AuthorisationGranted` event the verifier relies on for standing access. A request under a standing authorisation MUST stay inside its scope and validity.
- `requires.enumerationAttestation` is optional. Without it, the verifier gets control proofs but no completeness claim from a provider.
- `delivery.method` is `presentation` (see `10-artifacts.md`). A presentation holds only the requested scope and is bound to this request. An export bundle is never sent to a verifier.
- The request is signed so the holder knows who is asking.

### Response (holder to verifier)

```json
{
  "vchProfile": "full-disclosure/0.1",
  "requestDigest": "sha256:4d2a...",
  "holder": [
    "did:pkh:eip155:100:0xHolder...",
    "did:key:z6Mk..."
  ],
  "controlProofs": [
    { "did": "did:pkh:eip155:100:0xHolder...", "alg": "ES256K", "sig": "..." },
    { "did": "did:key:z6Mk...", "alg": "EdDSA", "sig": "..." }
  ],
  "enumeration": {
    "issuer": "did:web:idp.example",
    "assurance": "A2",
    "asOf": "2026-12-07T09:00:00Z",
    "setDigest": "sha256:...",
    "credential": "eyJ..."
  },
  "scopeApplied": {
    "from": "2025-12-01",
    "to": "2026-12-07",
    "eventFamilies": ["invoice", "payment", "loan"]
  },
  "delivery": {
    "method": "presentation",
    "presentationDigest": "sha256:91fe...",
    "location": "https://holder-host.example/presentations/abc123"
  }
}
```

- `requestDigest` is the SHA-256 of the canonical request. Each control proof signs `requestDigest` together with that DID, so a proof can't be replayed for another request.
- `holder` is the declared DID set. `controlProofs` has one entry per DID.
- `enumeration` is present only if the request asked for it and the holder agreed. `credential` is an SD-JWT VC from the identity provider carrying `setDigest`, the digest of the sorted DID set it knows for this person as of `asOf`. The verifier recomputes the digest from `holder`. The provider's credential does not list the DIDs.
- `scopeApplied` may be narrower than the request. The verifier decides whether a narrower scope is acceptable. The completeness claim holds only inside `scopeApplied`.
- `delivery.location` is a locator hint, not part of anything signed. `presentationDigest` lets the verifier confirm the presentation they download is the one the holder meant to send.

### Verifier checks

1. Recompute `requestDigest` and confirm it matches the request they sent. Confirm the nonce is theirs and unexpired.
2. Verify a control proof for every DID in `holder`.
3. If an enumeration was required, check the issuer is on their trust list, the assurance meets the minimum, `asOf` is recent enough, and the digest of `holder` equals `setDigest`.
4. Fetch the presentation, check `presentationDigest`, then run the verification algorithm on its contents (`03-signing-anchoring.md`).
5. Report which parts of the request were met and which were not.
