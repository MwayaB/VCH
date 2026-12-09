# 02. Canonical schemas

Informal shapes for agreement. Formal JSON Schemas go in `schemas/` in Phase B.

Conventions: amounts are decimal strings, never floats. Currency is an ISO 4217 code or a CAIP-19 asset id. Times are RFC 3339. Ids are `urn:vch:evt:sha256:<hex>`.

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
  "subjects": ["did:web:shop.example", "did:pkh:eip155:8453:0xBuyer..."],
  "refs": [],
  "claimedAt": "2026-12-07T09:00:00Z",
  "payloadCommitment": {
    "digests": ["sha256:...", "sha256:..."]
  },
  "proofs": [
    { "alg": "EdDSA", "kid": "did:web:shop.example#key-1", "jws": "eyJ..." }
  ]
}
```

`payloadCommitment.digests` are SD-JWT-style: each is SHA-256 of `base64url(JSON([salt, name, value]))`. The holder reveals chosen `[salt, name, value]` triples. Public events may use `payload` instead.

## InvoiceIssued: minimal

```json
{ "issuer": "did:web:shop.example", "amount": "12.00", "currency": "USDC" }
```

## InvoiceIssued: full (all optional beyond the minimum)

```json
{
  "invoiceNo": "INV-2026-0142",
  "issuer": "did:web:shop.example",
  "recipient": { "did": "did:pkh:eip155:8453:0xBuyer...", "hint": "optional label" },
  "currency": "MWK",
  "amount": "125500.00",
  "lines": [{ "desc": "Maize flour 50kg", "qty": "5", "unitPrice": "25100.00" }],
  "issueDate": "2026-12-07",
  "terms": { "net": 14, "dueDate": "2026-12-21" },
  "related": [],
  "receipts": [{ "scheme": "mra-eis", "number": "...", "url": "..." }],,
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

`documents[].cid` locates the ciphertext. `documents[].commit` is `SHA-256(salt || plaintext)` so it cannot be guessed from the digest, and lets the holder prove which plaintext the event committed to. `documents` is an ordinary payload field and can be hidden or revealed independently.

`settlementPreference` lists the issuer's accepted ways to pay. Each entry has a `method` (a chain id or a rail id, see `03-signing-anchoring.md`), an optional `asset`, and `payTo`. A payer may use any listed method. The issuer accepts each listed method at par with the invoice currency, so a kwacha token listed on an MWK invoice counts as MWK. Settling at any other rate needs a conversion record, which v0.1 does not define.

## PaymentRecorded

```json
{
  "payer": "did:pkh:eip155:8453:0xBuyer...",
  "payee": "did:web:shop.example",
  "amount": "125.50",
  "currency": "USDC",
  "settlement": {
    "method": "eip155:8453",
    "ref": { "txHash": "0x...", "logIndex": 3 }
  },
  "receipts": [{ "scheme": "mra-eis", "number": "...", "url": "..." }],
  "purpose": "optional self-declared tag"
}
```

`receipts` is optional, and `url` within it is optional. Either side may cite receipts, an issuer in `InvoiceIssued` and a payer in `PaymentRecorded`. A receipt is graded on its own and never changes how the settlement is graded (see `12-receipts.md`).
With an invoice, the envelope carries `refs: [{ "rel": "settles", "id": "<invoice id>" }]`. Without one, `refs` is empty. `logIndex` is present for token transfers and omitted for native-asset transfers (for example xDAI on Gnosis Chain), where the verifier checks the transaction's `from`, `to` and `value` instead. For a token, `currency` is its CAIP-19 asset id, for example `eip155:100/erc20:0x...`. `method` is a CAIP-2 chain id or a namespaced rail id. The core treats them the same way: the method's profile defines `ref` and how a verifier checks it. See `03-signing-anchoring.md`.

**Parties.** `payer` and `payee` are each a DID, or an account reference for methods where parties have no DID:

```json
{ "account": { "method": "mobile-money/airtel-mw", "commit": "sha256:..." } }
```

`commit` is a salted commitment to the account identifier (for example a phone number). The salt is shared only with a verifier who needs it. An unsalted hash is not enough, since phone numbers are easy to enumerate.

**A payment with no public ledger.** The same shape, with a rail method and optional evidence:

```json
{
  "payer": { "account": { "method": "mobile-money/airtel-mw", "commit": "sha256:..." } },
  "payee": "did:web:shop.example",
  "amount": "12000.00",
  "currency": "MWK",
  "settlement": {
    "method": "mobile-money/airtel-mw",
    "ref": { "reference": "..." },
    "evidence": null
  }
}
```

`evidence` is `null` or one of:

```json
{ "type": "operator-signature", "issuer": "did:web:operator.example", "jws": "eyJ..." }
{ "type": "attestation", "issuer": "did:web:importer.example", "credential": "eyJ..." }
```

The core defines how an event cites a payment and how the citation is graded (see `03-signing-anchoring.md`). How a given method's records are parsed and authenticated is defined by that method's profile.

## LoanOriginated (essentials)

`lender`, `borrower`, `principal`, `currency`, `schedule` (list of `{ due, amount }`), `cureDays`, optional `interest`, `disputeTerms`.

## DisputeOpened (essentials)

`target` (event id), `kind` (`accuracy`, `amount`, `authenticity`, `unauthorised`, `identity_theft`, `other`), `claim` (commitment), `requestedRemedy`, optional `resolverPreference`.

## DisputeResolved (essentials)

`dispute`, `outcome`, `effects` (machine-readable list), `authorityCredential`, `decisionDocCommitment`, `appealWindowDays`.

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
  "delivery": { "method": "presentation" },
  "expiresAt": "2026-12-14T00:00:00Z",
  "proofs": [{ "alg": "EdDSA", "kid": "did:web:lender.example#key-1", "jws": "eyJ..." }]
}
```

- `purpose`, `scope` and `expiresAt` are required. The holder's software shows them before the holder agrees.
- `requires.enumerationAttestation` is optional. Without it, the verifier gets control proofs but no completeness claim from a provider.
- `delivery.method` is `presentation` (see `10-artifacts.md`). A presentation holds only the requested scope and is bound to this request. An export bundle is never sent to a verifier.
- The request is signed so the holder knows who is asking.

### Response (holder to verifier)

```json
{
  "vchProfile": "full-disclosure/0.1",
  "requestDigest": "sha256:4d2a...",
  "holder": [
    "did:pkh:eip155:8453:0xHolder...",
    "did:key:z6Mk..."
  ],
  "controlProofs": [
    { "did": "did:pkh:eip155:8453:0xHolder...", "alg": "ES256K", "sig": "..." },
    { "did": "did:key:z6Mk...", "alg": "EdDSA", "sig": "..." }
  ],
  "enumeration": {
    "issuer": "did:web:idp.example",
    "assurance": "A2",
    "asOf": "2026-12-07T09:00:00Z",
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
- `enumeration` is present only if the request asked for it and the holder agreed. `credential` is an SD-JWT VC from the identity provider stating that `holder` is the complete list of DIDs it knows for this person as of `asOf`.
- `scopeApplied` may be narrower than the request. The verifier decides whether a narrower scope is acceptable. The completeness claim holds only inside `scopeApplied`.
- `presentationDigest` lets the verifier confirm the presentation they download is the one the holder meant to send.

### Verifier checks

1. Recompute `requestDigest` and confirm it matches the request they sent. Confirm the nonce is theirs and unexpired.
2. Verify a control proof for every DID in `holder`.
3. If an enumeration was required, check the issuer is on their trust list, the assurance meets the minimum, `asOf` is recent enough, and the credential lists exactly the declared set.
4. Fetch the presentation, check `presentationDigest`, then run the normal verification algorithm on its contents (`03-signing-anchoring.md`).
5. Report which parts of the request were met and which were not.
