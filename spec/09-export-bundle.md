# 09. Export bundle

A portable, self-verifying file format for a holder's own history. It moves a set of events between hosts, backs them up, or takes them out of a host entirely. It is a file format, not a service. It is for the owner's own use and is not what a verifier receives. See `10-artifacts.md` for how it differs from a presentation and a sealed event.

The bundle layout is also the recommended on-disk format for host-free operation (`15-hosts-and-locators.md`).

## Layout

```
bundle/
  manifest.json
  sealed/<id-hex>.json            sealed events (16-sealing-and-delivery.md)
  payloads/<cid>                  ciphertext parts
  keys/<id-hex>.json              the owner's wraps for that event
  credentials/<digest-hex>.txt    identity credentials, as issued
  statements/<name>.json          key-agreement statements held or received (hints)
  verification/
    did/<name>.json               DID document snapshots
    status/<name>.json            status list snapshots
```

The directory is the canonical form. For transport it is a ZIP archive of the directory (deflate, relative paths, `manifest.json` first). A content-addressed archive format may be added later.

`keys/<id-hex>.json` is `{ "id": "<event id>", "wraps": [ { "keyId": "<the owner's key-agreement key id>", "wrap": { ... } } ] }`. A bundle is private, so it may name the owner's key ids.

## Two kinds of export

**Full export.** Everything below, for the owner's own devices and for backup. It is encrypted whenever it leaves the owner's device (rule 8).

**Hosting export.** Only the opaque parts: `sealed/`, `payloads/` and the anchor references, with no `keys/`, `credentials/` or `statements/`. This is what a host needs in order to store and serve events, and it can read none of it. The owner keeps the wraps and credentials, and presents a credential to a host on purpose when the host's own onboarding needs one.

## Manifest

```json
{
  "vchBundle": "0.1",
  "exportedAt": "2026-12-09T12:00:00Z",
  "owner": ["did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK"],
  "events": [
    {
      "id": "urn:vch:evt:sha256:9a1c6f3e0b7d4f2a8c5e1d3b7f9a2c4e6b8d0f1a3c5e7b9d1f3a5c7e9b1d3f5a",
      "sealed": "sealed/9a1c6f3e.json",
      "payload": { "cid": "bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi", "file": "payloads/bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi" },
      "wrappedKeys": "keys/9a1c6f3e.json",
      "inclusion": { "leafIndex": 3, "treeSize": 8, "path": ["0x1111111111111111111111111111111111111111111111111111111111111111", "0x2222222222222222222222222222222222222222222222222222222222222222"], "root": "0x3333333333333333333333333333333333333333333333333333333333333333" },
      "anchors": [
        { "chain": "eip155:100", "ref": { "txHash": "0x4444444444444444444444444444444444444444444444444444444444444444", "logIndex": 0 } }
      ]
    }
  ],
  "credentials": [
    {
      "digest": "sha256:5555555555555555555555555555555555555555555555555555555555555555",
      "type": "LegalEntity",
      "issuer": "did:web:kyc.example",
      "subject": "did:web:shop.example",
      "validUntil": "2027-12-01T00:00:00Z",
      "status": { "uri": "https://kyc.example/status/7", "index": 412 },
      "file": "credentials/55555555.txt"
    }
  ],
  "keyAgreement": [
    { "did": "did:web:shop.example", "seq": 4, "file": "statements/shop.json" }
  ],
  "verification": {
    "dids": [{ "did": "did:web:kyc.example", "file": "verification/did/kyc.json", "fetchedAt": "2026-12-09T11:59:00Z" }],
    "statusLists": [{ "uri": "https://kyc.example/status/7", "file": "verification/status/7.json", "fetchedAt": "2026-12-09T11:59:00Z", "digest": "sha256:6666666666666666666666666666666666666666666666666666666666666666" }]
  },
  "locators": []
}
```

`inclusion` is the Merkle proof from the event's leaf to the batch root. `anchors` lists where the batch root was published. Each entry's `ref` is the locator defined by that chain's profile. If the same batch was anchored on several chains, `inclusion` is shared and only `anchors` grows.

## What a full export contains

- Every sealed event that names the owner, and every sealed event the owner signed. That includes the owner's `AuthorisationGranted`, `AuthorisationRevoked`, `AuthorityDelegated`, `KeyRotated` and `AttestationRevoked` events.
- The sealed `EvidenceRecorded` and `ObservationRecorded` events that target those events.
- Ciphertext payload parts, and the owner's wraps for each event.
- Inclusion proofs and anchor references.
- The owner's identity credentials, as issued, with the verification material needed to check them offline.
- Key-agreement statements the owner holds, as hints.

Private keys are never in a bundle.

## Rules

1. **Self-verifying.** A bundle contains everything the verification algorithm needs except live chain access and live lookups, once the reader has a key to open the wraps. Snapshots stand in for DID documents and status lists, and carry the time they were fetched.
2. **No host-specific required fields.** Importers ignore unknown fields.
3. **Wraps stay wrapped.** A wrap opens only under one of the owner's key-agreement keys. A bundle never contains plaintext event keys or private keys.
4. **Complete on request.** A host MUST be able to produce a hosting export of everything it holds for the owner. The owner's devices produce the full export, since they hold the wraps.
5. **Pending anchors.** For events not yet anchored, `inclusion` is omitted and `anchors` is empty or missing. The event is treated as pending.
6. **Sequence gaps are expected.** A bundle holds events from other signers' streams, so `seq` gaps appear. Gap detection applies only to a stream's own checkpoints.
7. **Importers re-verify.** An importer MUST NOT trust the manifest. It recomputes ids, opens sealed events with the keys it holds, and checks signatures, proofs, credentials and anchor logs itself.
8. **Encrypted whenever it leaves the owner's device.** A full export that is stored with, or sent through, any third party MUST be encrypted as an age v1 file (X25519 recipients) to every key-agreement key the owner lists as active, device and recovery. A plain full export is acceptable only on the owner's own device. A hosting export contains only opaque parts and needs no further encryption.
9. **No raw identity documents.** Credentials are bundled as issued. They carry attributes, never document images or scans. Identity verification material that an issuer holds stays with the issuer.
10. **Snapshots are hints with timestamps.** They let verification run offline, and they are not authority. An importer refreshes live status where it can, and the report shows the snapshot's age.
11. **Importing is not onboarding.** A receiving host validates the original issuer's credential and does not reissue or supersede it. Importing creates no KYC status and transfers no KYC liability (`04-identity.md`).
12. **Locators are hints.** A bundle may carry locators for content. They never change an id and are not needed to verify (`15-hosts-and-locators.md`).

## Multi-device recovery and rotation

- A full export is encrypted to all of the owner's active keys, so any device, or the recovery key, can open it.
- A new device that joins reads old events only after an existing device re-wraps them to the new key (`16-sealing-and-delivery.md`). The new wraps go into the owner's own private store and the next full export.
- After a key rotation, wraps made to a retired key stay valid for as long as the owner keeps that private key. Re-wrap what still matters to the new key, then retire the old one.
- If every key is lost, the content is recoverable only from other recipients, who SHOULD re-wrap on request after verifying continuity of identity. If none remains, it is lost. A recovery key listed when the events were sent is the one safeguard that does not depend on anyone else.
- A hosting export cannot be opened by the host, and gives it nothing to lose. A full export is as safe as the keys that open it.
