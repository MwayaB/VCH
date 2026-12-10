# 09. Export bundle

A portable, self-verifying file format for a holder's own history. It moves a set of events between hosts, backs them up, or takes them out of a host entirely. It is a file format, not a service. It is for the owner's own use and is not what a verifier receives. See `10-artifacts.md` for how it differs from a presentation.

The bundle layout is also the recommended on-disk format for host-free operation (`15-hosts-and-locators.md`).

## Layout

```
bundle/
  manifest.json
  envelopes/<id-hex>.json
  payloads/<cid>              ciphertext
  keys/<id-hex>.json          content keys wrapped to the owner
  credentials/<digest-hex>.txt   identity credentials, as issued
  verification/
    did/<name>.json           DID document snapshots
    status/<name>.json        status list snapshots
```

The directory is the canonical form. For transport, a bundle is a ZIP archive of the directory (deflate, no encryption, relative paths, `manifest.json` first). A content-addressed archive format may be added later.

## Manifest

```json
{
  "vchBundle": "0.1",
  "exportedAt": "2026-12-09T12:00:00Z",
  "owner": ["did:pkh:eip155:100:0xHolder..."],
  "events": [
    {
      "id": "urn:vch:evt:sha256:9f2c...",
      "envelope": "envelopes/9f2c....json",
      "payload": { "cid": "bafy...", "file": "payloads/bafy..." },
      "wrappedKeys": "keys/9f2c....json",
      "inclusion": { "leafIndex": 3, "treeSize": 8, "path": ["0x...", "0x..."], "root": "0x..." },
      "anchors": [
        { "chain": "eip155:100", "ref": { "txHash": "0x...", "logIndex": 0 } }
      ]
    }
  ],
  "credentials": [
    {
      "digest": "sha256:...",
      "type": "LegalEntity",
      "issuer": "did:web:kyc.example",
      "subject": "did:web:shop.example",
      "validUntil": "2027-12-01T00:00:00Z",
      "status": { "uri": "https://kyc.example/status/7", "index": 412 },
      "file": "credentials/....txt"
    }
  ],
  "verification": {
    "dids": [{ "did": "did:web:kyc.example", "file": "verification/did/kyc.json", "fetchedAt": "2026-12-09T11:59:00Z" }],
    "statusLists": [{ "uri": "https://kyc.example/status/7", "file": "verification/status/7.json", "fetchedAt": "2026-12-09T11:59:00Z", "digest": "sha256:..." }]
  },
  "locators": []
}
```

`inclusion` is the Merkle proof from the event's leaf to the batch root. `anchors` lists where the batch root was published. Each entry's `ref` is the locator defined by that chain's profile. If the same batch was anchored on several chains, `inclusion` is shared and only `anchors` grows.

## What a bundle contains

- Every event that names the owner, and every event the owner signed. That includes the owner's `AuthorisationGranted`, `AuthorisationRevoked`, `AuthorityDelegated`, `KeyRotated` and `AttestationRevoked` events.
- The `EvidenceRecorded` and `ObservationRecorded` events that target those events.
- Ciphertext payloads, with content keys wrapped to the owner's key-agreement key.
- Inclusion proofs and anchor references.
- The owner's identity credentials, as issued, with the verification material needed to check them offline.

## Rules

1. **Self-verifying.** A bundle contains everything the verification algorithm needs except live chain access and live lookups. Snapshots stand in for DID documents and status lists, and carry the time they were fetched.
2. **No host-specific required fields.** Importers ignore unknown fields.
3. **Keys stay wrapped.** Content keys are wrapped to the owner's key. A bundle never contains plaintext content keys or private keys.
4. **Complete on request.** A host MUST be able to produce a bundle of everything in the list above that it holds. Subsets are allowed when the owner asks for them.
5. **Pending anchors.** For events not yet anchored, `inclusion` is omitted and `anchors` is empty or missing. The event is treated as pending.
6. **Sequence gaps are expected.** A bundle holds events from other signers' streams, so `seq` gaps appear. Gap detection applies only to a stream's own checkpoints.
7. **Importers re-verify.** An importer MUST NOT trust the manifest. It recomputes ids and checks signatures, proofs, credentials and anchor logs itself.
8. **Sensitive.** A bundle holds encrypted payloads, wrapped keys and credentials, so treat it as private. It is for migration and backup, not for showing to a verifier.
9. **No raw identity documents.** Credentials are bundled as issued. They carry attributes, never document images or scans. Identity verification material that an issuer holds stays with the issuer.
10. **Snapshots are hints with timestamps.** They let verification run offline, and they are not authority. An importer refreshes live status where it can, and the report shows the snapshot's age.
11. **Importing is not onboarding.** A receiving host validates the original issuer's credential and does not reissue or supersede it. Importing creates no KYC status and transfers no KYC liability (`04-identity.md`).
12. **Locators are hints.** A bundle may carry locators for content. They never change an id and are not needed to verify (`15-hosts-and-locators.md`).
13. **Rotation.** Wrapped keys target the owner's key-agreement key at export time. After a rotation the owner decrypts with the old key and re-wraps for the new one. If the owner has lost the old key, the content stays recoverable only from other recipients, and a signer SHOULD re-wrap on request. If none exists, it is lost.
