# 10. Artifacts at a glance

Everything the protocol moves between parties, and which of it is an event.

| Artifact | What it is | Signed by | Anchored | Seen by | Purpose |
|---|---|---|---|---|---|
| Envelope | One event: a signed wrapper holding metadata, links and payload commitments | The event's signer | Yes: its id is a Merkle leaf | The parties it names, and whoever they pass it to | Record a fact |
| Payload | The encrypted content of an event: fields and documents | Not separately; committed by digest in the envelope | No | Holders of a wrapped key | Keep sensitive content private |
| Export bundle | A complete container of envelopes, ciphertext, owner-wrapped keys, proofs and anchor references | Not signed; importers re-verify everything | No | The owner and their next host | Migrate or back up |
| Request | A verifier's ask: scope, purpose, nonce, expiry | The verifier | No | The holder | Ask for disclosure |
| Response | The holder's answer: control proofs, optional completeness credential, scope applied, pointer to a presentation | The holder (control proofs over the request digest) | No | The verifier | Answer a request |
| Presentation | The requested slice of history: envelopes, chosen field disclosures, proofs, anchor references, optional document keys | The holder, over the request digest and the presentation contents | No | The verifier | Show evidence |

## What is and isn't an event

Only an envelope is an event. It lives in a stream, has a `seq`, and is anchored. Requests, responses, presentations and export bundles are not events, are not on any stream, and are never anchored. They are exchanges and containers built from events.

## How they fit together

- **Creating a fact.** The signer produces an envelope and a payload. The envelope's id is batched and anchored.
- **Moving your own history.** The owner exports a bundle. The new host imports it and re-verifies everything.
- **Showing history.** A verifier sends a request. The holder returns a response and a presentation. The verifier checks them.

## Export bundle versus presentation

| | Export bundle | Presentation |
|---|---|---|
| Audience | The owner and their hosts | One verifier |
| Scope | Everything the host holds that names the owner | Only what the request asks for |
| Content access | Content keys wrapped to the owner | Chosen field disclosures; document keys wrapped to the verifier only if requested |
| Redaction | None | Fields not disclosed stay hidden |
| Bound to a request | No | Yes: request digest, nonce, expiry (null digest for a holder-initiated presentation) |
| Lifetime | Long-lived | Short-lived |
| Sensitivity | Private. Never given to a verifier | Disclosed by choice. Irreversible once read |

A bundle's keys are wrapped to the owner, so a verifier could not read it anyway. A verifier receives a presentation.

## Presentation shape (informal)

```json
{
  "vchPresentation": "0.1",
  "requestDigest": "sha256:4d2a...",
  "events": [
    {
      "envelope": { "...": "the full signed envelope" },
      "disclosures": ["<base64url([salt, name, value])>"],
      "inclusion": { "leafIndex": 3, "treeSize": 8, "path": ["0x..."], "root": "0x..." },
      "anchors": [{ "chain": "eip155:100", "ref": { "txHash": "0x...", "logIndex": 0 } }]
    }
  ],
  "documents": [],
  "holderProof": { "alg": "ES256K", "kid": "did:pkh:...", "sig": "..." }
}
```

- Each disclosure reveals one `[salt, name, value]` triple that matches a digest in the envelope's `payloadCommitment`. Fields without a disclosure stay hidden.
- `documents` is empty unless the request asks for them. When present, each entry gives the ciphertext location and a content key wrapped to the verifier.
- `holderProof` signs the request digest and a digest of the presentation contents.
- Envelopes are not encrypted, so a presentation reveals each included envelope's type, subjects and links even when most fields stay hidden.

The formal schema is Phase B.
