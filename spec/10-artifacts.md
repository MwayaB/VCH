# 10. Artifacts at a glance

Everything the protocol moves between parties, and which of it is an event.

| Artifact | What it is | Signed by | Anchored | Seen by | Purpose |
|---|---|---|---|---|---|
| Envelope | One event: a signed wrapper holding metadata, links and payload commitments | The event's signer | Yes: its id is a Merkle leaf | The parties it names, and whoever they pass it to | Record an assertion, evidence, an observation, an authorisation |
| Payload | The encrypted content of an event: fields and documents | Not separately. Committed by digest in the envelope | No | Holders of a wrapped key | Keep sensitive content private |
| Credential | An issuer's signed statement binding a DID to attributes (`04-identity.md`) | The issuer | No (an `IdentityAttested` event records its issuance) | The holder, and whoever the holder presents it to | Identity, entity and representation binding |
| Export bundle | A complete container of the holder's own history and credentials | Not signed. Importers re-verify everything | No | The owner and their next host | Migrate or back up |
| Request | A verifier's ask: scope, purpose, nonce, expiry, optional authorisation | The verifier | No | The holder | Ask for disclosure |
| Response | The holder's answer: control proofs, optional completeness credential, scope applied, pointer to a presentation | The holder (control proofs over the request digest) | No | The verifier | Answer a request |
| Presentation | The requested slice of history | The holder, over the request digest and the presentation contents | No | The verifier | Show evidence |
| Verification report | A verifier's record of what it checked and derived (`14-reducers.md`) | Optionally the verifier | No | The verifier and its auditors | Audit trail |

## What is and isn't an event

Only an envelope is an event. It lives in a stream, has a `seq`, and is anchored. Authorisations, evidence and observations are events. Credentials, requests, responses, presentations, bundles and reports are not events, are not on any stream, and are never anchored. They are exchanges and containers built from events and credentials.

## How they fit together

- **Creating a fact.** The signer produces an envelope and a payload. The envelope's id is batched and anchored.
- **Moving your own history.** The owner exports a bundle. The new host imports it and re-verifies everything.
- **Showing history.** A verifier sends a request. The holder returns a response and a presentation. The verifier checks them and keeps a report.
- **Standing access.** The holder records an `AuthorisationGranted` for the verifier. Requests under it cite its id.

## Export bundle versus presentation

| | Export bundle | Presentation |
|---|---|---|
| Audience | The owner and their hosts | One verifier |
| Scope | Everything the host holds that names or was signed by the owner | Only what the request asks for |
| Encrypted payloads | Included, in full | Only where the request asks for documents |
| Content keys | Wrapped to the owner | Not included, except document keys wrapped to the verifier on request |
| Field-level content | Whole encrypted payloads | Chosen disclosures only. Others stay hidden |
| Evidence and observations | All those targeting the owner's events | Those relevant to the requested claims |
| Proofs and anchors | All | For the included events |
| Identity credentials | As issued, with all disclosures the owner holds | A holder-bound presentation with selected disclosures |
| Disclosure authorisations | The owner's own events, as part of the history | The cited grant and its inclusion proof, when a standing authorisation applies |
| Verification material | Snapshots, with fetch times | Optional hints |
| Locators | Optional hints | Optional hints |
| Bound to a request | No | Yes: request digest, nonce, expiry (null digest for a holder-initiated presentation) |
| Lifetime | Long-lived | Short-lived |
| Sensitivity | Private. Never given to a verifier | Disclosed by choice. Irreversible once read |

A bundle's keys are wrapped to the owner, so a verifier could not read it anyway. A verifier receives a presentation.

## Presentation shape (informal)

```json
{
  "vchPresentation": "0.1",
  "requestDigest": "sha256:4d2a...",
  "authorisation": {
    "envelope": { "...": "the AuthorisationGranted envelope" },
    "inclusion": { "leafIndex": 1, "treeSize": 2, "path": ["0x..."], "root": "0x..." },
    "anchors": [{ "chain": "eip155:100", "ref": { "txHash": "0x...", "logIndex": 0 } }]
  },
  "events": [
    {
      "envelope": { "...": "the full signed envelope" },
      "disclosures": ["<base64url([salt, name, value])>"],
      "evidence": ["<EvidenceRecorded envelope>"],
      "observations": ["<ObservationRecorded envelope>"],
      "inclusion": { "leafIndex": 3, "treeSize": 8, "path": ["0x..."], "root": "0x..." },
      "anchors": [{ "chain": "eip155:100", "ref": { "txHash": "0x...", "logIndex": 0 } }]
    }
  ],
  "credentials": ["<SD-JWT VC presentation with key binding over the request nonce and audience>"],
  "documents": [],
  "verification": { "dids": [], "statusLists": [] },
  "holderProof": { "alg": "ES256K", "kid": "did:pkh:eip155:100:0xHolder...#blockchainAccountId", "sig": "..." }
}
```

- Each disclosure reveals one `[salt, name, value]` triple that matches a digest in the envelope's `payloadCommitment`. Fields without a disclosure stay hidden.
- `authorisation` is present when the request cites a standing authorisation. The holder's software checks that the grant is active before releasing anything (`14-reducers.md`).
- `documents` is empty unless the request asks for them. When present, each entry gives the ciphertext's content id and a content key wrapped to the verifier.
- `holderProof` signs the request digest and a digest of the presentation contents.
- Envelopes are not encrypted, so a presentation reveals each included envelope's type, subjects and links even when most fields stay hidden.

The formal schema is a Phase B item and MUST match this shape.
