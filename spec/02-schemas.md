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
  "currency": "USDC",
  "amount": "125.50",
  "lines": [{ "desc": "Maize flour 50kg", "qty": "5", "unitPrice": "25.10" }],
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
  "settlementPreference": [{ "chain": "eip155:8453", "asset": "USDC", "payTo": "0xShop..." }]
}
```

`documents[].cid` locates the ciphertext. `documents[].commit` is `SHA-256(salt || plaintext)` so it cannot be guessed from the digest, and lets the holder prove which plaintext the event committed to. `documents` is an ordinary payload field and can be hidden or revealed independently.

## PaymentRecorded

```json
{
  "payer": "did:pkh:eip155:8453:0xBuyer...",
  "payee": "did:web:shop.example",
  "amount": "125.50",
  "currency": "USDC",
  "settlement": {
    "type": "evm-tx",
    "chain": "eip155:8453",
    "txHash": "0x...",
    "logIndex": 3
  },
  "purpose": "optional self-declared tag"
}
```

With an invoice, the envelope carries `refs: [{ "rel": "settles", "id": "<invoice id>" }]`. Without one, `refs` is empty. `settlement` may also be `{ "type": "rail-receipt", "issuer": "did:web:...", "receiptRef": "..." }`.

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
  "delivery": { "method": "bundle" },
  "expiresAt": "2026-12-14T00:00:00Z",
  "proofs": [{ "alg": "EdDSA", "kid": "did:web:lender.example#key-1", "jws": "eyJ..." }]
}
```

- `purpose`, `scope` and `expiresAt` are required. The holder's software shows them before the holder agrees.
- `requires.enumerationAttestation` is optional. Without it, the verifier gets control proofs but no completeness claim from a provider.
- `delivery.method` is `bundle` (an export bundle, see `09-export-bundle.md`) or `presentation` (selected events and fields, see `06-privacy.md`).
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
    "method": "bundle",
    "bundleDigest": "sha256:91fe...",
    "location": "https://holder-host.example/exports/abc123"
  }
}
```

- `requestDigest` is the SHA-256 of the canonical request. Each control proof signs `requestDigest` together with that DID, so a proof can't be replayed for another request.
- `holder` is the declared DID set. `controlProofs` has one entry per DID.
- `enumeration` is present only if the request asked for it and the holder agreed. `credential` is an SD-JWT VC from the identity provider stating that `holder` is the complete list of DIDs it knows for this person as of `asOf`.
- `scopeApplied` may be narrower than the request. The verifier decides whether a narrower scope is acceptable. The completeness claim holds only inside `scopeApplied`.
- If `delivery.method` is `bundle`, `bundleDigest` lets the verifier confirm the file they download is the one the holder meant to send.

### Verifier checks

1. Recompute `requestDigest` and confirm it matches the request they sent. Confirm the nonce is theirs and unexpired.
2. Verify a control proof for every DID in `holder`.
3. If an enumeration was required, check the issuer is on their trust list, the assurance meets the minimum, `asOf` is recent enough, and the credential lists exactly the declared set.
4. Fetch the bundle, check `bundleDigest`, then run the normal verification algorithm on its contents (`03-signing-anchoring.md`).
5. Report which parts of the request were met and which were not.