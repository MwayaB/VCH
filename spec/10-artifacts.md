# 10. Artifacts at a glance

Everything the protocol moves between parties, and which of it is an event.

| Artifact | What it is | Signed by | Anchored | Seen by | Purpose |
|---|---|---|---|---|---|
| Inner envelope | One event: a signed wrapper holding metadata, links and payload commitments (`01-events.md`) | The event's signer | Yes: its id is a Merkle leaf | Readers only. Never held in the clear by a host | Record an assertion, evidence, an observation, an authorisation |
| Sealed event | The inner envelope, padded and encrypted (`16-sealing-and-delivery.md`) | Not separately. The inner envelope is signed | No. Its `id` is the anchored leaf | Anyone who holds the bytes. It reveals only the id and a bucketed size | Store and transport an event without revealing it |
| Payload part | The encrypted content of an event: fields and documents | Not separately. Committed by digest in the envelope | No | Holders of a wrap | Keep sensitive content private |
| Wrap | The event key, encrypted to one recipient key | Not signed | No | One recipient | Give a reader access |
| Delivery message | One recipient's wraps, plus the sealed event or a hint | Not signed | No | The recipient and its inbox operator | Deliver an event |
| Delivery receipt | An inbox operator's statement that it accepted a message | The inbox operator | No | The sender, and whoever it shows | Delivery proof |
| Key-agreement statement | A DID's signed key-agreement keys, inbox and validity | The DID's key | No | Senders | Let others wrap to you |
| Credential | An issuer's signed statement binding a DID to attributes (`04-identity.md`) | The issuer | No (an `IdentityAttested` event records its issuance) | The holder, and whoever the holder presents it to | Identity, entity and representation binding |
| Export bundle | A container of the holder's own history and credentials | Not signed. Importers re-verify everything | No | The owner, their devices and their next host (a hosting export is opaque) | Migrate or back up |
| Request | A verifier's ask: scope, purpose, nonce, expiry, optional authorisation | The verifier | No | The holder | Ask for disclosure |
| Response | The holder's answer: control proofs, optional completeness credential, scope applied, pointer to a presentation | The holder (control proofs over the request digest) | No | The verifier | Answer a request |
| Presentation | The requested slice of history | The holder, over the request digest and the presentation contents | No | The verifier | Show evidence |
| Verification report | A verifier's record of what it checked and derived (`14-reducers.md`) | Optionally the verifier | No | The verifier and its auditors | Audit trail |

## What is and isn't an event

Only an inner envelope is an event. It lives in a stream, has a `seq`, and is anchored. Authorisations, evidence and observations are events. Sealed events, wraps, delivery messages and receipts, key-agreement statements, credentials, requests, responses, presentations, bundles and reports are not events, are not on any stream, and are never anchored. They are exchanges and containers built from events and credentials.

## How they fit together

- **Creating a fact.** The signer produces an inner envelope and a payload, seals both, and delivers a sealed event and a wrap to each subject's inbox. The event's id is batched and anchored.
- **Moving your own history.** The owner exports a bundle. A hosting export gives a new host only opaque parts. The owner's devices restore from an encrypted full export.
- **Showing history.** A verifier sends a request. The holder returns a response and a presentation. The verifier checks them and keeps a report.
- **Standing access.** The holder records an `AuthorisationGranted` for the verifier. Requests under it cite its id.

## Sealed event, export bundle and presentation

| | Sealed event | Export bundle | Presentation |
|---|---|---|---|
| Audience | Anyone who stores or relays it | The owner and their hosts | One verifier |
| What it exposes | An id and a bucketed size | Nothing to a host (hosting export). Everything the owner holds (full export) | The decrypted inner envelope of each presented event, and chosen disclosures |
| Scope | One event | Everything the host holds that names or was signed by the owner | Only what the request asks for |
| Encrypted payloads | Separate parts, referenced by digest | Included, in full | Only where the request asks for documents |
| Event keys | Never inside it | The owner's wraps (full export only) | Not included, except document keys wrapped to the verifier on request |
| Field-level content | Whole encrypted payloads | Whole encrypted payloads | Chosen disclosures only. Others stay hidden |
| Evidence and observations | Sealed events like any other | All those targeting the owner's events | Those relevant to the requested claims |
| Proofs and anchors | The id is the anchored leaf | All | For the included events |
| Identity credentials | None | As issued, with all disclosures (full export only) | A holder-bound presentation with selected disclosures |
| Disclosure authorisations | None | The owner's own events | The cited grant and its inclusion proof, when a standing authorisation applies |
| Verification material | None | Snapshots, with fetch times (full export only) | Optional hints |
| Bound to a request | No | No | Yes: request digest, nonce, expiry (null digest for a holder-initiated presentation) |
| Lifetime | Long-lived | Long-lived | Short-lived |
| Sensitivity | Public-safe ciphertext, but linkable by id | Private. Never given to a verifier | Disclosed by choice. Irreversible once read |

A bundle's wraps open only under the owner's keys, so a verifier could not read it anyway. A verifier receives a presentation.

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
      "envelope": { "...": "the full inner envelope, decrypted" },
      "disclosures": ["<base64url([salt, name, value])>"],
      "evidence": ["<EvidenceRecorded inner envelope>"],
      "observations": ["<ObservationRecorded inner envelope>"],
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
- A presentation carries decrypted inner envelopes, so it reveals each included event's type, subjects, stream, refs and signer even when most payload fields stay hidden. Hiding header fields from a verifier is deferred to v0.2 (`06-privacy.md`).

The formal schema is in `schemas/` and MUST match this shape.
