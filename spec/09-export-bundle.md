# 09. Export bundle

A portable, self-verifying file format for moving a set of events between hosts, or out of a host entirely. It is a file format, not a service.

## Layout

```
bundle/
  manifest.json
  envelopes/<id-hex>.json
  payloads/<cid>            ciphertext
  keys/<id-hex>.json        wrapped content key(s)
```

## Manifest

```json
{
  "vchBundle": "0.1",
  "exportedAt": "2026-12-07T12:00:00Z",
  "owner": ["did:pkh:eip155:8453:0xHolder..."],
  "events": [
    {
      "id": "urn:vch:evt:sha256:9f2c...",
      "envelope": "envelopes/9f2c....json",
      "payload": { "cid": "bafy...", "file": "payloads/bafy..." },
      "wrappedKeys": "keys/9f2c....json",
      "inclusion": {
        "leafIndex": 3,
        "treeSize": 8,
        "path": ["0x...", "0x...", "0x..."],
        "root": "0x..."
      },
      "anchor": {
        "chain": "eip155:8453",
        "txHash": "0x...",
        "logIndex": 0
      }
    }
  ]
}
```

## Rules

1. **Self-verifying.** A bundle contains everything the verification algorithm needs except live chain access (to find the `Anchored` log) and key resolution.
2. **No host-specific required fields.** Importers ignore unknown fields.
3. **Keys stay wrapped.** Content keys are wrapped to the owner's key. Bundles never contain plaintext keys.
4. **Complete on request.** A host MUST be able to produce a bundle of every event it holds that names the owner's DIDs. Subsets are allowed when the owner asks for them.
5. **Pending anchors.** For events not yet anchored, `inclusion` and `anchor` are omitted and the event is treated as pending.
6. **Sequence gaps are expected.** A bundle holds events from other signers' streams, so `seq` gaps appear. Gap detection applies only to a stream's own checkpoints.
7. **Importers re-verify.** An importer MUST NOT trust the manifest. It recomputes ids and checks signatures and proofs itself.
8. **Sensitive.** A bundle holds encrypted payloads and wrapped keys, so treat it as private. It is for migration, not for showing to a verifier. Use presentations (see `06-privacy.md`) for that.