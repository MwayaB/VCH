# 16. Sealing and delivery

Normative. Events are signed, then **sealed** for storage and transport. A host, indexer, storage provider or inbox operator that holds sealed events sees opaque ciphertext. It does not see event types, parties, links, streams, sequence numbers or timestamps. This file defines the cryptographic suite, the sealed event, key wraps, padding, commitment padding, key-agreement statements, delivery messages and receipts, multi-device keys, and the limits of what sealing gives. Why sealing exists, and what it deliberately does not cover, is in `PRIVACY-REVIEW.md` and `06-privacy.md`.

The signed envelope in `01-events.md` is the **inner envelope**. Nothing about signing, ids, anchoring, reducers or payload schemas changes. Sealing governs interchange and third-party storage. An implementation MAY keep plaintext on a device that is allowed to read it.

## Suite `vch-seal-1`

| Component | Choice |
|---|---|
| Key wrap | HPKE (RFC 9180), base mode: DHKEM(X25519, HKDF-SHA256), HKDF-SHA256, ChaCha20-Poly1305 |
| Content encryption | ChaCha20-Poly1305 (RFC 8439) |
| Subkey derivation | HKDF-SHA256 (RFC 5869) |
| Padding | Padmé, with a floor of 256 bytes |
| Encrypted bundles | age v1 with X25519 recipients (`09-export-bundle.md`) |

A reader MUST reject an unknown `suite`. A new suite gets a new identifier. There is no negotiation.

## Event key and subkeys

`K_e` is 32 random bytes from a cryptographically secure generator, fresh for every event and never reused.

Subkeys are `HKDF-SHA256(salt = "vch-seal-1", ikm = K_e, info = label || 0x00 || id, length = 32)`, with `id` the event id string and `label` one of:

- `vch/envelope` for the sealed event;
- `vch/part/<n>` for payload parts: `0` is the full payload, `1` and up are the documents in the order of `documents`.

Each subkey is used for exactly one encryption. Nonces are still random 96-bit values.

## Sealed event

```json
{
  "vchSealed": "0.1",
  "suite": "vch-seal-1",
  "id": "urn:vch:evt:sha256:4000ac67da6bde82fa870ca58fa5ec381c37878a757f3dfc7b2c07d50efb7abe",
  "nonce": "eDd7UldXtJRCf4kB",
  "ciphertext": "yAbNnHFs-_20djxx3ROUs-YC_OgSkaAzi_jjIlQWrDIPXGtSZ2V0PxfmSIzhx_gF9aHwr07QUlDAIROflYV-MVBRCABcoGzjemQa6EA5vTw9GlMwY8Dh0qZwk1J-KKdk2wmO1BIE-niuNj-Boiv7B6qIBEkA07n10u05cA4QFaogoaxIC6TO4yoVcZzDJ8yQADmGFrRYOFa4R_p9494EcV0aUB9X44deR2UMzzVyRTeFgz_Uvpy52IRsxcVBj-WSWXukXxpT7NwAgWehnwIs7GDID2J32MFEi9c7PIBbD7mlOfkmx9YAzfjrtnVI5hgo0FLl812N0yFq73OeaGloJNWaTR57qRdzJXAFJdWoooRkUh0pkqPN_VOMaSpeJWS_89cAcsY9va2kRZ8o2p7WhLZ5mAst7amvPaIPE5eRLTw"
}
```

**Seal.**
1. `P` is the JCS-canonical inner envelope, including `proofs`, as UTF-8 bytes.
2. Pad: append `0x80`, then zero bytes, until the length is `max(256, padme(len(P) + 1))`.
3. Encrypt with ChaCha20-Poly1305 under the `vch/envelope` subkey, a random 96-bit nonce, and associated data `"vch-sealed-0.1" || 0x00 || suite || 0x00 || id` (UTF-8). `ciphertext` is the output including the 16-byte tag.

**Open.** Decrypt, strip trailing zero bytes and one `0x80`, parse the JSON, recompute the id from the inner envelope without `id` and `proofs`, and compare it with the sealed event's `id` and the inner `id`. Reject any mismatch. The check also defeats substitution of ciphertext.

**Padmé.** For `L >= 2`: `E = floor(log2(L))`, `S = floor(log2(E)) + 1`, `lastBits = E - S`, `mask = (1 << lastBits) - 1`, `padme(L) = (L + mask) & ~mask`. Padding hides event size and so type, at no more than about 12% overhead.

## Payload parts

The full payload (when it is held encrypted off the envelope) and each document are sealed the same way under their `vch/part/<n>` subkeys, with associated data `"vch-part-0.1" || 0x00 || suite || 0x00 || id || 0x00 || n`, padded with the same rule. Each part is stored by `cid`, the hash of its ciphertext. `documents[].commit` stays `SHA-256(salt || plaintext)`.

## Key wrap

```json
{
  "suite": "vch-seal-1",
  "enc": "X7Krdu2b2gNLGSxIxwaTWSUvzNoWjZJazArn0xbAtT4",
  "ct": "-NyzQwjlxp9GozyvpivZIkdrGMeKEU6xRONKXjdPfWDEA0EOQYisJ4U2SjhxYwjN"
}
```

A wrap is the HPKE single-shot `Seal` of `K_e` to the recipient's X25519 key-agreement key:

- `info` = `"vch-wrap-0.1" || 0x00 || suite || 0x00 || id` (UTF-8)
- `aad` = `"vch-wrap-aad-0.1" || 0x00 || id` (UTF-8)
- `enc` is the 32-byte encapsulated key, `ct` the 48-byte ciphertext (32 bytes of key and a 16-byte tag), both base64url without padding.

**Context binding.** The `id` is in both `info` and `aad`, so a wrap opens only for its own event and cannot be moved to another. The suite is in `info`. HPKE's key schedule binds the recipient's public key, so a wrap opens only under the key it was made for, and the wrap carries no recipient identifier. A recipient tries its active and retired private key-agreement keys in turn.

**Rules.**
- One wrap per recipient key. A recipient with several keys gets several wraps.
- The sender uses a fresh ephemeral key for every wrap, and never reuses `enc`.
- A wrap is not stored beside the sealed event. Each reader keeps its own. The signer keeps its own, so it can re-wrap after a rotation.
- Opening a wrap yields `K_e`. The reader derives the subkeys, opens the sealed event, and verifies the id.

## Commitment padding

`payloadCommitment.digests` would otherwise reveal how many fields an event has, to everyone who can read the envelope, including a verifier who receives a presentation.

- Every sealed event uses `payloadCommitment`. A public `payload` is allowed only for events meant to be public, and those need not be sealed.
- The number of digests `D` is a power of two, with `8 <= D <= 256`, and `D = max(8, nextPowerOfTwo(n + 1))` for `n` real fields. So there is always at least one decoy, and events with up to seven fields look the same.
- A decoy digest is `"sha256:" || hex(SHA-256(32 random bytes))`. Real digests are also SHA-256 outputs, so the two cannot be told apart.
- The list is sorted ascending by hex value and holds no duplicates, so order leaks nothing.
- `n` MUST NOT exceed 255.

Each real digest is `SHA-256(base64url(JSON([salt, name, value])))` with a salt of at least 128 bits, as before. Low-entropy events stay unguessable because the digests are salted, so the event id is unguessable too.

## Key-agreement statements

A recipient's X25519 key is found in one of three ways.

- **`did:key`:** derive the X25519 key from the Ed25519 key. No statement is needed. The key cannot be rotated without a new DID.
- **`did:web`:** the DID document's `keyAgreement` entry. Rotation is a document update, tracked by snapshots.
- **Any DID, and always for `did:pkh`:** a signed **key-agreement statement**. It is not an event.

```json
{
  "vchKeyAgreement": "0.1",
  "did": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "seq": 2,
  "keys": [
    { "keyId": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK#ka-1", "kem": "X25519", "key": "gXQJloeiZiH04s3XzAOz2s7bP7liJVsar9Azyr6DFTA", "role": "device" },
    { "keyId": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK#ka-2", "kem": "X25519", "key": "sQJTdkyLIz-zdULiNAHHtFDlpvl1HztaAU9vZ-i8mZ0", "role": "device" },
    { "keyId": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK#ka-r", "kem": "X25519", "key": "tpHkTieeIibX1jEUjxNAqoELSDi2KCjIEeZfT-J6A8E", "role": "recovery" }
  ],
  "revoked": ["did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK#ka-0"],
  "inbox": "https://inbox.host-b.example/u/abc123",
  "audience": "did:web:shop.example",
  "challenge": "b7c1e9aa",
  "validFrom": "2026-12-09T00:00:00Z",
  "validUntil": "2027-03-09T00:00:00Z",
  "proof": { "alg": "EdDSA", "kid": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK#z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK", "jws": "eyJhbGciOiJFZERTQSIsInR5cCI6InZjaC1rYStqc29uIn0..c2lnbmF0dXJl" }
}
```

**Fields.** `keys` has one to sixteen entries, each `keyId` a fragment of `did`. `role` is `device` or `recovery`. `revoked` lists key ids that must no longer be used. `inbox` is the delivery endpoint. `audience` optionally binds the statement to one counterparty. `challenge` echoes a value the requester supplied.

**Signing.** `EdDSA` and `ES256K` statements are a compact JWS, detached payload, protected header `typ: "vch-ka+json"`, over the JCS of the statement without `proof`. An `EIP712` statement signs the typed data `KeyAgreement { string statementDigest }` in the domain `{ name: "VCH", version: "0.1" }`, where `statementDigest` is the `sha256:` digest of the same canonical bytes. Distinct `typ` and typed-data type keep a statement signature from being replayed as anything else.

**Verification.** A sender accepts a statement only if all hold:
1. it matches the schema, and `proof.kid` belongs to `did`;
2. `proof.kid` is a key the DID authorises at `validFrom` (the key itself for `did:key`, the account for `did:pkh`, a verification method in the document for `did:web`, accounting for any `KeyRotated` event);
3. the signature verifies;
4. `validFrom <= now < validUntil`;
5. if `audience` is present, the sender is that audience;
6. if the sender supplied a `challenge`, it matches;
7. `seq` is not lower than the highest `seq` the sender has seen for this DID and audience. The same `seq` with different content is a conflict: reject both and warn.

**Rotation and revocation.** A new statement has a higher `seq`. It lists the current keys, and puts any key it removes into `revoked` once. A sender MUST use only the keys of the highest-`seq` valid statement it knows, MUST NOT wrap to a revoked key, and refreshes an expired statement before sending. `validUntil` SHOULD be at most 90 days after `validFrom`. A holder keeps retired private keys to open old wraps, and may delete them only when nothing wrapped to them is still needed. Rotating a signing key (`KeyRotated`) does not rotate key-agreement keys. A statement signed with a key that was rotated out before `validFrom` is invalid.

**First contact.** A statement proves that the DID's key vouches for the agreement key. It does not prove that the DID is the one the sender meant. That depends on how the sender obtained the DID: from an HTTPS link from a known merchant, from a credential, or from an earlier relationship. Where the DID arrived over an untrusted channel, the first statement is as trustworthy as that channel. Later statements are chained by the same DID's key and by `seq`. A replayed older statement is caught by `seq` only for a sender that has seen a newer one, which is why `validUntil` is short and a handshake carries a `challenge`.

## Key scope and compromise

How widely a key-agreement key is used decides how much its compromise exposes.

- **Relationship-scoped keys are recommended for institutions.** A business, lender, bureau or host that deals with many counterparties SHOULD use a separate key-agreement key, and where practical a separate DID, for each relationship or small group of relationships.
- **Identity-wide keys remain permitted.** One key for every relationship is simpler. It enlarges the blast radius of a compromise.
- **What a compromise exposes.** Whoever holds the private key and has captured a sealed event and the wrap addressed to that key can read that event. That is every event and payload part wrapped to that key and captured earlier, by a host, an inbox operator, a network observer or a backup. Captured material is not limited to the period of the compromise.
- **What rotation protects.** Rotating the key, by publishing a statement that revokes it, protects only events wrapped after the rotation. It does not protect events already wrapped to the old key. Re-wrapping an event to a new key restores the owner's access under that key. It protects nothing an attacker has already captured.

## Multi-device keys and recovery

- A statement lists one key per device and optionally one `recovery` key held offline.
- A sender wraps `K_e` to every listed active key, including the recovery key.
- A device added later reads only events wrapped to it. An existing device **re-wraps** older events: open the wrap, wrap `K_e` to the new key, store the new wrap in the owner's private store. Wraps are never pushed back to senders or hosts.
- The bundle key is wrapped to all device keys and the recovery key (`09-export-bundle.md`).
- If every key is lost, content is recoverable only from other recipients. The signer SHOULD re-wrap on request, after verifying continuity of identity (a succession link or a recovery credential, `04-identity.md`). If no recipient remains, it is lost. A recovery key listed at the time an event was sent is the only way to survive total device loss without anyone's help.
- Removing a device revokes its key for future events. It does not take back what that device could already read.

## Delivery messages

```json
{
  "vchDelivery": "0.1",
  "id": "urn:vch:evt:sha256:4000ac67da6bde82fa870ca58fa5ec381c37878a757f3dfc7b2c07d50efb7abe",
  "wraps": [
    { "suite": "vch-seal-1", "enc": "X7Krdu2b2gNLGSxIxwaTWSUvzNoWjZJazArn0xbAtT4", "ct": "-NyzQwjlxp9GozyvpivZIkdrGMeKEU6xRONKXjdPfWDEA0EOQYisJ4U2SjhxYwjN" }
  ],
  "sealed": {
    "vchSealed": "0.1",
    "suite": "vch-seal-1",
    "id": "urn:vch:evt:sha256:4000ac67da6bde82fa870ca58fa5ec381c37878a757f3dfc7b2c07d50efb7abe",
    "nonce": "eDd7UldXtJRCf4kB",
    "ciphertext": "yAbNnHFs-_20djxx3ROUs-YC_OgSkaAzi_jjIlQWrDIPXGtSZ2V0PxfmSIzhx_gF9aHwr07QUlDAIROflYV-MVBRCABcoGzjemQa6EA5vTw9GlMwY8Dh0qZwk1J-KKdk2wmO1BIE-niuNj-Boiv7B6qIBEkA07n10u05cA4QFaogoaxIC6TO4yoVcZzDJ8yQADmGFrRYOFa4R_p9494EcV0aUB9X44deR2UMzzVyRTeFgz_Uvpy52IRsxcVBj-WSWXukXxpT7NwAgWehnwIs7GDID2J32MFEi9c7PIBbD7mlOfkmx9YAzfjrtnVI5hgo0FLl812N0yFq73OeaGloJNWaTR57qRdzJXAFJdWoooRkUh0pkqPN_VOMaSpeJWS_89cAcsY9va2kRZ8o2p7WhLZ5mAst7amvPaIPE5eRLTw"
  }
}
```

A delivery message carries the wraps for one recipient's keys, never another recipient's. It carries the sealed event inline, or `hint.uri` (a locator hint) for large ones. At least one is required. A recipient advertises an inbox in its key-agreement statement, or a `VCHInbox` service entry in its DID document.

**Inbox rules.**
- **I1 Idempotent.** Delivering an id the recipient already holds is a no-op. Replays are harmless: wraps and sealed events are bound to the id and to the recipient's key.
- **I2 Verify before accepting.** The recipient opens a wrap, opens the sealed event, recomputes the id, and runs verification (`03-signing-anchoring.md`). Failure means reject.
- **I3 Integrity.** An operator or network can drop, delay, reorder or duplicate a message. It cannot alter one undetected or read it.
- **I4 Order.** None guaranteed. Readers cope with events that arrive before the ones they reference.
- **I5 Retry.** A sender SHOULD retry with exponential backoff, capped at one hour, for at least 72 hours, until a receipt or a permanent refusal.
- **I6 Abuse.** An inbox MAY rate-limit, require sender capabilities, or require proof of work. That policy is outside the protocol. A refusal is permanent only if it says so.
- **I7 Size.** Inline `sealed` should stay under about 1 MiB. Larger events use `hint.uri`.
- **I8 Observation.** An inbox operator sees the recipient endpoint, the sender's network address unless relayed, the time and the size. It sees nothing else.

## Delivery receipts

```json
{
  "vchReceipt": "0.1",
  "id": "urn:vch:evt:sha256:4000ac67da6bde82fa870ca58fa5ec381c37878a757f3dfc7b2c07d50efb7abe",
  "recipient": "did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK",
  "inbox": "did:web:inbox.host-b.example",
  "receivedAt": "2026-12-09T10:05:00Z",
  "proof": { "alg": "EdDSA", "kid": "did:web:inbox.host-b.example#key-1", "jws": "eyJhbGciOiJFZERTQSIsInR5cCI6InZjaC1rYStqc29uIn0..c2lnbmF0dXJl" }
}
```

An inbox operator MAY sign a receipt. It is a compact JWS, detached payload, protected header `typ: "vch-receipt+json"`, over the JCS of the receipt without `proof`. It shows that the inbox accepted the message for that recipient. It does not show that the recipient read or accepted the event. Where the spec asks for delivery proof (`DefaultDeclared` precondition 4, `01-events.md`), a receipt, or the recipient's own acknowledgement, serves.

## Algorithm agility and post-quantum migration

Status: intended approach. Nothing here changes `vch-seal-1`, and no new algorithm is specified or implemented in v0.1.

**Exposure.** The content ciphertext (ChaCha20-Poly1305 under a 256-bit key) and the SHA-256 ids are not the weak point against a large quantum computer. The exposed parts are the X25519 key agreement that protects each event key, and the classical signatures (Ed25519, secp256k1) that authenticate events, statements and credentials. A party that records sealed events and wraps today could open them later if X25519 is broken ("harvest now, decrypt later"). Data that must stay confidential for many years should be treated as exposed to that risk from the start.

**One knob: the suite.** Every sealed event, wrap and delivery message names its `suite`. The suite is bound into every HPKE `info` and AEAD `aad`, and readers reject suites they do not know. A change to key establishment or content encryption is a new suite identifier, never an edit to an existing one.

**Key establishment.** The planned path is a new suite whose HPKE KEM is a standardised hybrid of X25519 and a NIST-standardised post-quantum KEM (ML-KEM), so that an attacker has to break both. VCH will adopt an IETF-specified hybrid KEM ciphersuite for HPKE once one is final and has independent implementations. It will not define its own combiner. The rest of the construction (HKDF subkeys, ChaCha20-Poly1305, padding) stays.

**How it is introduced without breaking anything.**
- *Sealed data.* Existing sealed events stay readable under `vch-seal-1` for as long as holders keep their keys. A reader keeps support for every suite it has ever issued or accepted. There is no flag day.
- *Identifiers.* An event id is the hash of the inner envelope, which does not depend on the suite. Re-sealing an event under a new suite gives a different sealed blob with the same id. Anchors, `refs`, inclusion proofs, delivery bookkeeping and presentations keep working because they use the id.
- *Statements.* A key-agreement statement can list keys for more than one suite. A sender wraps the event key under every suite that the recipient lists and the sender supports, and a recipient opens whichever it can. During the transition a sender SHOULD send both a classical and a hybrid wrap. A sender's policy can set a minimum suite. Statements are signed, so an attacker cannot remove the hybrid keys from a current statement, and `seq` and `validUntil` limit the replay of an old one.
- *Interoperability.* A party that does not yet support the new suite keeps reading and writing `vch-seal-1`. A recipient that lists only classical keys keeps receiving classical wraps.
- *Old data.* Re-wrapping an old event key under the new suite protects the copy a holder still keeps, against future capture. It does not protect anything an attacker has already captured. That limit cannot be removed.

**Signatures.** An envelope already carries a list of proofs, so an event can hold a classical and a post-quantum signature at once. A post-quantum algorithm is a new proof `alg` and a new DID verification method type. Anchoring helps: an event anchored before a cut-over date is bound to its id by a public timestamp, so a verifier's policy can keep accepting classical signatures on events anchored before that date and require a post-quantum or hybrid signature after it. Credentials and statements follow the same rule.

**Bundles.** Encrypted bundles use age v1 with X25519 recipients, so full exports stored with third parties share the harvest-now exposure. They would move to a successor recipient type once one is stable.

**What triggers it.** A final standard for the hybrid KEM, mature independent implementations, and the cryptographic review gate applying to the new suite. No date is committed.

## Limits

Sealing hides relationships from parties that hold only ciphertext. It does not do the following.

- **No forward secrecy at rest.** Wraps use the recipient's static key-agreement key. If that private key is later compromised, anyone who kept the wraps and sealed events can open them, however long ago they were captured. Rotating or revoking a key protects only later events. It does not protect what was already captured. Mitigations: relationship-scoped keys, which limit what one compromise exposes (see Key scope and compromise), periodic rotation, deleting retired wraps and blobs where you control them, and assuming exposure after a compromise.
- **Revocation is not recall.** Removing a key, ending a read grant or revoking a credential cannot take back anything already read.
- **Event ids are stable and linkable.** The same id appears in anchor logs and inclusion proofs, in `refs` between events, in presentations, bundles, delivery messages and receipts. Anyone who sees an id in two places can connect the two sightings. A verifier who receives the same event from two holders learns the two are connected. An id reveals nothing about content, because it hashes salted commitments. Mitigations: present only what is needed, use pairwise DIDs, anchor in shared batches.
- **Public fork detection is lost.** With cleartext headers, anyone holding envelopes could notice two events at one stream and sequence number. Sealed, only readers can. See `06-privacy.md`.
- **Traffic metadata remains.** Hosts and inbox operators see arrival times, sizes (bucketed) and network addresses. Anchoring shows the anchorer's activity. Public settlement transactions show counterparties and amounts.
- **Readers keep what they read.** A counterparty, an authorised verifier, a host given a read grant, or an attester can retain and pass on what it decrypted.
- **First-contact trust is not removed.** A statement proves that a DID's key vouches for an agreement key. It does not prove that the DID is the one the sender meant. That depends on how the sender obtained the DID (see Key-agreement statements, First contact).
- **Host-enforced access control is trust, not cryptography.** A host that releases data under an authorisation can read everything it filters. The protocol cannot make it honour a scope or a revocation, or stop it keeping what it read. The verifier's audit trail is the only after-the-fact evidence.
- **Quantum exposure of today's key agreement.** Wraps made under `vch-seal-1` can be opened later if X25519 is broken. The planned migration is in Algorithm agility and post-quantum migration above.
