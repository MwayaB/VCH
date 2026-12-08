# 06. Privacy and selective disclosure

## Data classes

- **P0, public chain:** Merkle roots only.
- **P1, off-chain encrypted:** a random content key per event, wrapped with HPKE to each authorised party. Ciphertext is content-addressed and stored anywhere.
- **P2, disclosed to a verifier:** selected fields or events with proofs.

## Rules

- Per-field salted digests (SD-JWT style), salts at least 128 bits, so low-entropy values like amounts or names cannot be guessed from digests.
- The issuer MUST wrap the content key for every subject the event names. The subject can always read their own records.
- No personal data, wallet addresses or amounts appear in anchors.
- Presentations are short-lived and audience-bound (nonce, verifier id, expiry). Revoking access stops future access; it cannot recall what was already disclosed.
- Supporting evidence and documents are optional. Whoever holds them decides whether to present them.

## Disclosure mechanisms

1. **Event presentation.** Reveal chosen events and chosen fields with signatures and anchor proofs. Example: twelve rent payments, amounts redacted.
2. **Attested summaries.** An indexer or attester that has seen the events signs a summary credential ("verified inflow over 12 months in range X to Y, N counterparties, no undisputed defaults") with a methodology URI. Cheap and practical; trust moves to the attester.
3. **Zero-knowledge or unlinkable proofs** (range and set-membership, BBS). Out of scope for v0.1. The commitment structure leaves room for them.

## Completeness

A holder can hide bad events by not presenting them. Cryptography cannot fix that. The protocol offers a scoped claim: the holder declares a set of streams and DIDs, and an indexer signs a **completeness credential** ("as of block B, I found N events across these streams naming these DIDs") with checkpoints for those streams. Lenders decide how much that is worth. Events in streams outside the declared set remain possible. Identity-bound enumeration is a stronger option, defined in the full-disclosure profile below.

## Full-disclosure profile

An optional profile for verifiers who need completeness, such as a lender underwriting a large loan. It is opt-in per verifier and per request. It is never the default, and no event type or service may require it as a condition of using the protocol.

**What the holder proves**
1. Control of every DID in a declared set, by signing a challenge from the verifier.
2. Optionally, an attestation from an identity provider that the set is the complete list of DIDs the provider knows for this holder (identity-bound enumeration).

**What the verifier receives**
- The DID set and the attestation, if any.
- Envelopes for events naming those DIDs, with the disclosures (and any document keys wrapped to the verifier) needed to read them, delivered as a presentation (see `10-artifacts.md`).
- Merkle inclusion proofs and anchor references for those events.

**Rules**
- A request MUST state its scope (DID set, time range, event types), its purpose and its expiry. The holder sees this before agreeing.
- Scope may be narrowed by time range or event family. The completeness claim then holds only within that scope.
- Disclosure is irreversible. Once a verifier has decrypted a payload, the protocol cannot make them forget it. Holder-side software SHOULD say so before the holder agrees.
- Verifiers SHOULD NOT ask for this profile when a presentation or an attested summary would do.
- Envelopes are not encrypted. A verifier who receives envelopes learns event types, subjects and links between events, even for payloads whose keys were not shared.

**Limits**
- Completeness covers only the DIDs in the declared set. A holder who has used pairwise DIDs the provider was never told about can still leave them out.
- The attestation is only as good as the identity provider's records and its willingness to be held to them.

## Erasure

Chain data holds nothing personal. Erasure means deleting ciphertext and keys, which leaves the digests unlinkable. Records that local rules require be kept are kept by their issuer.

## Known leak

Public-chain settlement transactions expose payment graphs regardless of this protocol. Fresh or pairwise addresses reduce linkage, and privacy-preserving rails can be used as settlement types where only a receipt reference is recorded.
