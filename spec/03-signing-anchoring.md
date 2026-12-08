# 03. Signing, anchoring and verification

## Canonicalisation and hashing

- JSON Canonicalization Scheme (RFC 8785) for all signed objects.
- SHA-256 for event ids, commitments and Merkle nodes.
- Event id = `urn:vch:evt:sha256:` + hex of SHA-256 over the canonical envelope without `id` and `proofs`.

## Signature suites (mandatory to implement)

- **EdDSA (Ed25519)** and **ES256K (secp256k1)** as JWS (RFC 7515), detached payload, signing the event id string.
- **EIP-712 wallet suite:** an existing wallet signs the typed event id (domain name `VCH`, version `0.1`). Verify with ecrecover for EOAs and ERC-1271 for contract wallets and multisigs. Other chains' wallet-signing standards are defined by chain profiles.

## Merkle tree

RFC 6962 tree hash over a list of leaves:
- leaf = `SHA256(0x00 || eventIdBytes)`
- node = `SHA256(0x01 || left || right)`
- split at the largest power of two smaller than n

A batch of one event has root = its leaf hash, so any single event can be anchored alone.

## Anchoring

Anchoring is chain-agnostic. An anchor is a public, timestamped, immutable record on any chain that commits to a Merkle root. An anchor reference is `{ "chain": <CAIP-2 id>, "ref": <locator> }`. The locator and the way a verifier checks it, including what counts as final, are defined by that chain's profile (for example a data-carrying transaction on a UTXO chain). The EVM profile below is the reference. A verifier supports the chains it chooses to.

### EVM profile (reference)

See `contracts/Anchor.sol`. It emits `Anchored(root, anchorer, count, uri)` and nothing else: no owner, no upgrade, no fees, no stored state. The earliest `Anchored` log for a root gives that root's time. `uri` optionally points to the batch manifest (the list of leaves) for inclusion-proof construction.

Anyone may anchor any root. Anchoring proves nothing about who authored the events. Authorship comes from event signatures.

## Document provenance

Document hashes are not in the contract. They are covered transitively:

```
document + salt  --SHA-256-->  documents[i].commit   (payload field in the event)
payload digests  --in-->       envelope
envelope         --JCS+SHA-256--> event id
event id         --Merkle leaf--> batch root
batch root       --anchor()--> Anchored log (block time)
```

A verifier given the plaintext, the salt, the (disclosed) payload field, the envelope, a Merkle inclusion proof and the chain log can check every link.

Why not put document hashes in the contract: batching keeps cost per event near zero; per-document on-chain hashes make documents guessable and linkable; and a single document can still be anchored directly as a batch of one.

## Time

`claimedAt` is untrusted. The anchor's block time is an upper bound ("existed before"). A lower bound is optional: events may embed a recent block hash. Lifecycle rules use anchor time where it exists.

## Checkpoints and equivocation

A signer may publish a signed `StreamCheckpoint` (stream, seq, head id) and include it in an anchor batch. It lets a verifier show that, at anchor time, the stream had nothing beyond seq N. Two valid events at the same stream and seq form an **equivocation proof**: any party can publish it, and the stream is marked faulted from the earlier anchor. The checkpoint leaf is a salted commitment, revealed only to the verifier who needs it, to avoid leaking activity volume.

## Settlement references

`settlement` is a typed object naming how value moved. The core defines two types.

| Type | Meaning | What the verifier checks | Grade |
|---|---|---|---|
| `chain-tx` | Value moved on a public chain | The chain profile's check: the transaction exists and is final, the asset (token or native), amount, sender and receiver match the event (for a token, the `from` and `to` of the token transfer, not the transaction's sender, so a relayed transaction counts), and the receiver matches the invoice's `settlementPreference` or a wallet the issuer proved control of (see `04-identity.md`) | E2 |
| `offchain` | Value moved on a rail with no public ledger (mobile money, bank transfer, cash) | Depends on `evidence`, below | E0 to E3 |

`chain-tx` carries `chain` (a CAIP-2 id) and a chain-specific locator. The EVM profile (`eip155:*`) uses `txHash` and, for token transfers, `logIndex`. Other chains define their own locator in a chain profile.

`offchain` carries `rail` (a namespaced identifier such as `mobile-money/airtel-mw`), `reference` (the rail's own transaction reference) and optional `evidence`:

| `evidence` | Grade |
|---|---|
| none | E0: the signer claims the payment happened |
| `operator-signature`: the rail operator signed the transaction record | E2, if the verifier trusts the operator's key |
| `attestation`: a third party who checked the source (for example a consented statement import) vouches for it | E3, if the verifier trusts the attester |

Counterparty acknowledgement adds E1 alongside any of these.

The core defines how an event cites an off-chain payment and how the citation is graded. How a given rail's statements and receipts are parsed and authenticated is defined by a rail profile. Settlement types not defined by the core use namespaced names. A verifier that does not support a type treats the settlement as unevidenced (E0).

**Binding to an invoice.** The payer signs `PaymentRecorded` with a `settles` ref to the invoice. The payee's signature is not required. A payer-side `settles` ref also acknowledges the invoice (E1). The payee may add `PaymentConfirmed` as corroboration, or open a dispute against the link. When payment precedes the invoice, the issuer links afterwards with a `settledBy` ref (see `01-events.md`). An optional profile may add a reference contract that emits the invoice id alongside the transfer.

## Verification algorithm

A verifier returns a report of named checks, not a boolean.

1. Schema validity and version support.
2. Recompute the id from canonical bytes.
3. Resolve the signer's key as it stood at anchor time (consult `KeyRotated` and revocations), verify the signature.
4. Authority: signer owns the stream or holds a valid `AuthorityDelegated` grant for this type and amount.
5. Stream integrity: `seq` and `prev` continuity, no equivocation.
6. Anchor: inclusion proof to a root present in an `Anchored` log on an accepted chain at the required depth.
7. References and lifecycle validity.
8. Derived status and evidence grade.
9. Explicit list of what was not verified: delivery of goods, legal validity, real-world identity of the signer unless a credential is presented.
