# 15. Hosts, independence and locators

## Independence

Nothing in the protocol requires a host. A conforming implementation MUST let a holder, with no host involved:

1. generate keys and DIDs (`did:key`, `did:pkh`), including key-agreement keys;
2. build, commit, sign and seal events;
3. store them locally in the bundle layout (`09-export-bundle.md`);
4. batch event ids into Merkle trees and publish anchors, or obtain anchors from anyone;
5. export bundles and produce presentations;
6. verify any event, bundle or presentation offline, except where verification needs live data (chain logs, authority lookups, status lists, DID documents). The verifier gets live data from any provider it chooses. Where a bundle carries snapshots, verification can run against them, and the report shows their age.

## What hosts provide

All of it is optional.

| Service | What it is | What it must not become |
|---|---|---|
| Storage | Keeps sealed events, encrypted payload parts and encrypted bundles for a party | The only copy. Every party can export everything it can read |
| Retrieval | Serves content by id | A gate on verification. Verification never depends on who serves the bytes |
| Inbox | Accepts delivery messages for a recipient (`16-sealing-and-delivery.md`) | A reader. It holds ciphertext and wraps it cannot open |
| Backup | Keeps extra copies, as encrypted bundles | A lock-in. Backups are bundles |
| Discovery | Tells a holder where its own content lives | A public index. No index keyed by DID, stream, subject or event type |
| Anchoring | Batches roots and pays gas | A trusted timestamp. Anyone may anchor, and anchors are public |
| Identity | Issues credentials as an attester | The only issuer. Credentials are non-exclusive (`04-identity.md`) |
| Hosted signing | Signs for a user as a custodian | Hidden. It is an explicit delegation (`04-identity.md`) |
| Indexing, release, resolution | Reads a holder's events to index them, release presentations under an authorisation, or rule on a dispute | A default reader. It reads only what the holder wrapped to it (`06-privacy.md`) |
| Payment relaying | Submits a payer-signed authorisation and pays the gas | A payment provider. It is an EVM-profile pattern |

An organisation may provide several of these. Reports disclose overlaps between host, attester, observer and verifier where known.

## What a host can observe

This is a design target and a test target (`PHASE-B-SCOPE.md`). A host that follows the spec, holding only sealed content, sees at most the following.

| Observer | Can see | Cannot see |
|---|---|---|
| Storage provider | Content ids, ciphertext sizes in padding buckets, upload and download times, uploader and downloader network addresses | Event types, parties, links, streams, sequence numbers, timestamps inside events, field counts, document names |
| Inbox operator | That a recipient endpoint received a message, when, from what address, and its size | Who sent it as a DID, what type it is, whom else it names, what it refers to |
| Authorised verifier | The decrypted inner envelopes it was presented, the disclosures the holder chose, the credentials the holder presented | Events not presented, undisclosed payload fields, the rest of the holder's streams |
| Indexer or releaser with read grants | Everything it holds wraps for | Everything else |
| Anchor service | Event ids it was asked to batch | Anything about them |

## Commitments and locators

| Immutable commitments | Mutable locators |
|---|---|
| Event id (a hash of the inner envelope) | URLs and API endpoints |
| Payload digests, `documents[].cid` and `commit`, `cid` of sealed parts | Gateway paths and storage buckets |
| Stream DID, anchor references, credential digests | The location of a `did:web` document |

Rules:
- **L1.** Signed content MUST NOT contain a locator that a verifier needs for verification. Fields that name a location (an anchor's `uri`, a response's `delivery.location`, a delivery message's `hint`, a bundle's `locators`) are hints.
- **L2.** A locator never changes a content id. Moving content means publishing new locators, never new events.
- **L3.** Verifiers identify content by id and check the bytes against it. Whoever served the bytes is untrusted.
- **L4.** A `did:web` DID embeds a domain, and its document is mutable. Verifiers keep key history through snapshots and `KeyRotated` events. Individuals SHOULD prefer host-independent DIDs.
- **L5.** A host MUST NOT hold content exclusively. Anything it stores for a party can be exported in the bundle format.
- **L6.** A host MUST NOT build or expose an index keyed by DID, stream, subject or event type. It could not, if it holds only sealed content. A holder who wants indexing builds it locally, or grants a service read access.

## Discovery

A holder's own client knows where its content is. Others learn only what the holder tells them.

- A sender finds a recipient's inbox in the recipient's key-agreement statement or a `VCHInbox` service entry in its DID document.
- A reader fetches sealed content by id from any location it has been given. Ids are 256-bit hashes of salted contents, so they cannot be enumerated.
- Locator records are private to the holder:

```json
{
  "id": "urn:vch:evt:sha256:9a1c6f3e0b7d4f2a8c5e1d3b7f9a2c4e6b8d0f1a3c5e7b9d1f3a5c7e9b1d3f5a",
  "locators": [
    { "type": "https", "uri": "https://host-b.example/sealed/9a1c6f3e" },
    { "type": "ipfs", "uri": "ipfs://bafy" }
  ],
  "observedAt": "2026-12-09T09:00:00Z"
}
```

A locator record is an unsigned hint, and it is never published keyed by a DID. A DID document MAY carry a `service` entry of type `VCHInbox`. Publishing the holder's host is optional and reveals which host the holder uses.

## Moving hosts

Export a bundle, import it at the new host, update the key-agreement statement's `inbox` with a higher `seq`, and update any DID service entry. Senders that learn the new statement deliver to the new inbox. The old host's content lapses. Nothing signed changes.

## Conformance

- **Host-free round trip:** generate keys, sign and seal events, commit documents, export a bundle, and verify it on a second implementation with no network, using the bundle's snapshots.
- **Opacity:** a dump of everything a storage provider and an inbox operator receive in a full lifecycle contains no event type, DID, stream, sequence number, ref or timestamp from inside an event. This is a Phase B test.
