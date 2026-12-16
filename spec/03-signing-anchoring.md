# 03. Signing, anchoring and verification

## Canonicalisation and hashing

- JSON Canonicalization Scheme (RFC 8785) for all signed objects.
- SHA-256 for event ids, commitments and Merkle nodes.
- Event id = `urn:vch:evt:sha256:` + hex of SHA-256 over the canonical envelope without `id` and `proofs`.

## Signature suites (mandatory to implement)

- **EdDSA (Ed25519)** and **ES256K (secp256k1)** as JWS (RFC 7515), detached payload, signing the event id string. Encoded as `{ alg, kid, jws }`.
- **EIP-712 wallet suite:** an existing wallet signs the typed event id (domain name `VCH`, version `0.1`). Verify with ecrecover for EOAs and ERC-1271 for contract wallets and multisigs. Encoded as `{ alg: "EIP712", kid, sig }` with a `0x`-prefixed hex `sig`. Other chains' wallet-signing standards are defined by chain profiles.

## Sealing

After signing, an event is sealed for storage and transport: the signed inner envelope is padded and encrypted under a fresh per-event key, and the key is wrapped to each reader (`16-sealing-and-delivery.md`). Signing is unchanged: the signature covers the id of the inner envelope, and the signature and the id are inside the ciphertext.

## Merkle tree

RFC 6962 tree hash over a list of leaves:
- leaf = `SHA256(0x00 || eventIdBytes)`
- node = `SHA256(0x01 || left || right)`
- split at the largest power of two smaller than n

A batch of one event has root = its leaf hash, so any single event can be anchored alone.

## Anchoring

Anchoring is chain-agnostic. An anchor is a public, timestamped, immutable record on any chain that commits to a Merkle root. An anchor reference is `{ "chain": <CAIP-2 id>, "ref": <locator> }`. The locator and the way a verifier checks it, including what counts as final, are defined by that chain's profile (for example a data-carrying transaction on a UTXO chain). The EVM profile below is the reference. A verifier supports the chains it chooses to.

### EVM profile (reference)

See `contracts/Anchor.sol`. It emits `Anchored(root, anchorer, count, uri)` and nothing else: no owner, no upgrade, no fees, no stored state. The earliest `Anchored` log for a root gives that root's time. `uri` optionally points to the batch manifest (the list of leaves) for inclusion-proof construction. It SHOULD be empty unless the batch manifest is meant to be public. It is a locator hint (`15-hosts-and-locators.md`): inclusion proofs can be built from any copy of the leaf list.

Anyone may anchor any root. Anchoring proves nothing about who authored the events. Authorship comes from event signatures.

## Anchoring and privacy

Anchors are public. What they show is the anchorer's address, the time, the batch size and the roots. Event ids are hashes of salted commitments, so roots reveal nothing about events, parties or links.

- Individuals SHOULD anchor through shared batches. A self-anchored batch publishes the anchorer's address, the time and the count.
- `uri` SHOULD be empty for private batches.
- A public batch manifest lists opaque ids only. It is safe because ids reveal nothing, but it lets anyone who later sees an id learn which batch it was in, and so its anchor time (`06-privacy.md`, Limits).

## Document provenance

Document hashes are not in the contract. They are covered transitively:

```
document + salt  --SHA-256-->  documents[i].commit   (payload field in the event)
payload digests  --in-->       envelope
envelope         --JCS+SHA-256--> event id
event id         --Merkle leaf--> batch root
batch root       --anchor()--> Anchored log (block time)
```

A verifier given the plaintext, the salt, the (disclosed) payload field, the envelope, a Merkle inclusion proof and the chain log can check every link. Documents are identified by content (`cid`, `commit`). Where they are stored does not matter to verification.

Why not put document hashes in the contract: batching keeps cost per event near zero; per-document on-chain hashes make documents guessable and linkable; and a single document can still be anchored directly as a batch of one.

## Time

- `claimedAt` is untrusted.
- **Anchor time** is the block time of the earliest `Anchored` log, on an accepted chain at the required depth, for a batch that contains the event's id. It is an upper bound: the event existed before then.
- An event's time `t(e)` is its anchor time. An event with no anchor is **pending**. Pending events are shown, flagged, and judged at the verifier's clock.
- Key validity, delegation validity and credential validity are evaluated at `t(e)`.
- A lower bound is optional: an event may embed a recent block hash.
- An event signed by an old key and anchored after a `KeyRotated` takes effect is accepted only within the `grace` the rotation declared, capped by the verifier's policy. Otherwise it is invalid, because nothing proves it predates the rotation.

## Checkpoints and equivocation

A signer may publish a signed `StreamCheckpoint` (stream, seq, head id) and include it in an anchor batch. It lets a verifier show that, at anchor time, the stream had nothing beyond seq N. Two valid events at the same stream and seq form an **equivocation proof**: any party can publish it, and the stream is marked faulted from the earlier anchor. The checkpoint leaf is a salted commitment, revealed only to the verifier who needs it, to avoid leaking activity volume.

## Settlement references

`settlement` names how value moved and where to find the record:

```json
{ "method": "<method id>", "ref": { } }
```

- `method` is a namespaced id: a CAIP-2 chain id (`eip155:100`) or a rail id (`mobile-money/airtel-mw`). The core treats them the same way. Whether a method is a chain or a rail is a property of its profile, not of the data model.
- `ref` is the locator in that method's own terms. The EVM profile (`eip155:*`) uses `txHash` and, for token transfers, `logIndex`. A rail profile defines the rail's reference.

A method's profile defines **observation procedures**: what a verifier or attester checks, from what source, and what a result confirms. For the EVM profile (procedure `evm/tx-check`): the transaction exists and is final, and the asset (token or native), amount and receiver match the event. For a token, the payer and receiver are the `from` and `to` of the transfer, not the transaction's sender, so a relayed transaction counts. The receiver must match an entry for this method in the invoice's `settlementPreference`, or an address or account the obligee proved control of (see `04-identity.md`).

A verifier records the result of its own check as a local observation in its report, or relies on an `ObservationRecorded` event from an observer it trusts. Further evidence for a settlement (an operator-signed record, an attested statement import) is recorded with `EvidenceRecorded` against the claim `payment.settled`. A verifier that does not support a method reports the claim as asserted only. Reference profiles for on-chain, mobile money, bank and cash settlement are in `11-settlement-methods.md`.

**Binding to an obligation.** The payer signs `PaymentRecorded` with a `settles` ref to the obligation event. The payee's signature is not required. A payer-side `settles` ref is also an implicit `ObligationAccepted` by the payer. The payee may add `PaymentConfirmed` as corroboration, or open a dispute against the link. When payment precedes the invoice, the obligee links afterwards with a `settledBy` ref (see `01-events.md`). An optional profile may add a reference contract that emits the obligation id alongside the transfer.

## Verification algorithm

A verifier returns a report, not a boolean (`14-reducers.md`). Steps 1 to 7 are per event. Steps 8 and 9 produce derived state.

0. If the input is a sealed event, open it: unwrap the event key with a key-agreement key the reader holds, decrypt, strip the padding, recompute the id and compare it with the sealed event's `id` (`16-sealing-and-delivery.md`). Events that cannot be opened are listed as unreadable.
1. Schema validity and version support.
2. Recompute the id from canonical bytes.
3. Resolve the signer's key as it stood at `t(e)` (consult `KeyRotated`, its grace, and DID document snapshots) and verify the signature.
4. Authority: the signer owns the stream, or holds a valid `AuthorityDelegated` chain for this event type and amount at `t(e)` (`04-identity.md`).
5. Stream integrity: `seq` and `prev` continuity, no equivocation.
6. Anchor: inclusion proof to a root present in an `Anchored` log on an accepted chain at the required depth.
7. References and lifecycle validity: ref targets exist and have the allowed types, and preconditions in `01-events.md` hold.
8. Run the reducers under the verifier's policy to produce claim status, obligation state, agreement state, authorisation state and binding evaluations.
9. Report the events and their checks, the derived state, the policy used, any role overlaps between host, attester, observer and verifier, and an explicit list of what was not verified: that goods were delivered or services performed (unless evidence is recorded and observed), legal validity, and the real-world identity of a signer unless a binding is presented.

## What verification establishes

Verification is independent when the verifier trusts no host and uses only the events it can read, their anchors, and DID and credential material it can check. Sealing changes who can verify what.

| Verifier | Can establish | Cannot establish |
|---|---|---|
| Anyone, holding only an id and a chain log | That the id is a leaf in an anchored batch, so something with that id existed before the anchor time | What it is, who signed it, what it says, or whether bytes stored under that id match it |
| A reader holding a wrap | Steps 0 to 9 for the events it can read: authenticity, stream integrity among those events, anchor, references, claim status | That it has seen every event, or that no fork exists among events it cannot read |
| A verifier holding a presentation | The same, for the events presented | That the holder presented everything, that no other events exist, or any state of unpresented events |

Nobody can establish through the protocol alone that a history is complete, that a hosted sealed blob is the event it claims to be (only a reader can check that), or that two readers hold the same set of events. Those are the gaps completeness credentials, counterparties' copies and policy exist to narrow.
