# 15. Hosts, independence and locators

## Independence

Nothing in the protocol requires a host. A conforming implementation MUST let a holder, with no host involved:

1. generate keys and DIDs (`did:key`, `did:pkh`);
2. build, commit and sign events;
3. store them locally in the bundle layout (`09-export-bundle.md`);
4. batch event ids into Merkle trees and publish anchors, or obtain anchors from anyone;
5. export bundles and produce presentations;
6. verify any event, bundle or presentation offline, except where verification needs live data (chain logs, authority lookups, status lists, DID documents). The verifier gets live data from any provider it chooses. Where a bundle carries snapshots, verification can run against them, and the report shows their age.

## What hosts provide

All of it is optional.

| Service | What it is | What it must not become |
|---|---|---|
| Storage | Keeps ciphertext, envelopes and credentials for a party | The only copy. Every party can export everything it can read |
| Retrieval | Serves content by id to authorised readers | A gate on verification. Verification never depends on who serves the bytes |
| Backup | Keeps extra copies | A lock-in. Backups are bundles |
| Discovery | Tells you where content lives | A registry that decides what exists |
| Anchoring | Batches roots and pays gas | A trusted timestamp. Anyone may anchor, and anchors are public |
| Identity | Issues credentials as an attester | The only issuer. Credentials are non-exclusive (`04-identity.md`) |
| Hosted signing | Signs for a user as a custodian | Hidden. It is an explicit delegation (`04-identity.md`) |
| Payment relaying | Submits a payer-signed authorisation and pays the gas | A payment provider. It is an EVM-profile pattern |

An organisation may provide several of these. Reports disclose overlaps between host, attester, observer and verifier where known.

## Commitments and locators

| Immutable commitments | Mutable locators |
|---|---|
| Event id (a hash of the envelope) | URLs and API endpoints |
| Payload digests, `documents[].cid` and `commit` | Gateway paths and storage buckets |
| Stream DID, anchor references, credential digests | The location of a `did:web` document |

Rules:
- **L1.** Signed content MUST NOT contain a locator that a verifier needs for verification. Fields that name a location (an anchor's `uri`, a response's `delivery.location`, a bundle's `locators`) are hints.
- **L2.** A locator never changes a content id. Moving content means publishing new locators, never new events.
- **L3.** Verifiers identify content by id and check the bytes against it. Whoever served the bytes is untrusted.
- **L4.** A `did:web` DID embeds a domain, and its document is mutable. Verifiers keep key history through snapshots and `KeyRotated` events. Individuals SHOULD prefer host-independent DIDs.
- **L5.** A host MUST NOT hold content exclusively. Anything it stores for a party can be exported in the bundle format.

## Locator records (informal)

```json
{
  "id": "urn:vch:evt:sha256:...",
  "locators": [
    { "type": "https", "uri": "https://host-b.example/events/..." },
    { "type": "ipfs", "uri": "ipfs://bafy..." }
  ],
  "observedAt": "2026-12-09T09:00:00Z"
}
```

A locator record is an unsigned hint, and a host MAY sign the records it serves. A DID document MAY carry a `service` entry of type `VCHStream` pointing to the holder's current host. Discovery needs no registry.

## Moving hosts

Export a bundle, import it at the new host, publish new locators, and update any DID service entry. The old host's locators lapse. Nothing signed changes.

## Conformance

A host-free round trip: generate keys, sign events, commit documents, export a bundle, and verify it on a second implementation with no network, using the bundle's snapshots. This is a Phase B conformance test.
