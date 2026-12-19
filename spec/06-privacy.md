# 06. Privacy and selective disclosure

## Data classes

- **P0, public chain:** Merkle roots only.
- **P1, sealed events and encrypted payload parts:** the signed envelope and the payload are encrypted under a per-event key, padded, and stored by id or content id anywhere (`16-sealing-and-delivery.md`). A host holding them sees ciphertext.
- **P2, disclosed to a verifier:** selected fields or events, with proofs.

## Metadata confidentiality

The payload used to be the only encrypted part of an event. Every envelope field (type, stream, sequence, subjects, refs, timestamps, signer) was readable by anyone holding the envelope, which let a host or indexer rebuild who dealt with whom. Events are now sealed, so those fields are readable only by parties that hold a wrap of the event key.

| Party | What it sees |
|---|---|
| Storage host or backup provider | Opaque sealed events and payload parts, their ids, bucketed sizes, arrival times and network origin |
| Inbox operator | That a recipient endpoint received a message, when, from what network address, and how large. Not the type, parties or links |
| Indexer or analytics service | Nothing, unless the holder wraps keys to it |
| Anchor service and chain observers | Roots, times, batch sizes and the anchorer's address. Not events, parties or links |
| Authorised verifier | The decrypted inner envelope of each presented event, and the disclosures the holder chose |
| Counterparty | What it already holds, and what it is sent |
| Network observer | Which hosts and inboxes a device talks to, and when |

What this does not cover is listed under Limits below. It is a confidentiality design, not an anonymity system.

## Rules

- Per-field salted digests (SD-JWT style), salts at least 128 bits, so low-entropy values like amounts or names cannot be guessed from digests. Digest lists are padded and sorted (`16-sealing-and-delivery.md`).
- The signer MUST seal every event that has a `payloadCommitment` and MUST deliver, to every subject, the sealed event and that subject's wraps. The subject can always read its own records.
- No personal data, wallet addresses or amounts appear in anchors. `uri` in an anchor log SHOULD be empty unless the batch manifest is meant to be public.
- Presentations are short-lived and audience-bound (nonce, verifier id, expiry). Revoking an authorisation stops future access. It cannot recall what was already disclosed.
- A request's purpose, scope and expiry are shown to the holder before they agree. Profile requests and responses are not anchored. Holders and verifiers keep their own logs, and a verifier's report is its audit trail.
- Supporting evidence and documents are optional. Whoever holds them decides whether to present them.
- Individuals SHOULD use a separate DID and a separate stream for each relationship, so that no single identifier or sequence of events links their relationships.

## Access, authorisation and consent

Four different things let someone read content. They are separate and none implies another.

| Mechanism | Who it serves | What it is | Where it lives |
|---|---|---|---|
| Key wrap | A reader of an event (a subject, a signer, a host or resolver the holder chose) | The ability to decrypt that event | Delivered with the event, kept by each reader (`16-sealing-and-delivery.md`) |
| Read grant | A host, indexer or resolver acting for a holder | A key wrap given on purpose. It is the only way such a party reads anything | The wraps the holder issues |
| Request response | One verifier, one request | The holder's agreement to a specific request, shown to the holder before agreeing | The response and presentation (`10-artifacts.md`) |
| Authorisation | One named verifier, standing | A scoped, time-limited permission for repeated or continuing access | `AuthorisationGranted` and `AuthorisationRevoked` in the holder's stream (`14-reducers.md`) |

A request under a standing authorisation MUST cite it and stay inside its scope and validity. Revoking an authorisation stops future releases. It cannot recall what was already disclosed.

**Enforcement needs readers.** Whoever releases data under an authorisation must read what it filters, because a scope is by claim, event family and date. A hosted service can enforce a scope only if the holder has given it read grants. Otherwise the holder's own software releases presentations. A holder who wants confidentiality from their host keeps the second arrangement. The verification report names the parties known to have read access.

**Events that name other parties.** The holder's disclosure is the holder's own act, governed by law and by what the originating party chose to include. The protocol asks for no counterparty consent. A party that wants to restrict onward disclosure keeps the field out of the event or encrypts it to chosen recipients.

## Disclosure mechanisms

1. **Event presentation.** Reveal chosen events and chosen payload fields with signatures and anchor proofs. A verifier sees the decrypted inner envelope of each presented event, which includes its type, subjects, stream, refs and signer. Example: twelve rent payments, amounts redacted.
2. **Attested summaries.** An indexer or attester that has read the events signs a summary credential ("verified inflow over 12 months in range X to Y, N counterparties, no undisputed defaults") with a methodology URI. Cheap and practical, but trust moves to the attester, and the attester needs read grants.
3. **Zero-knowledge or unlinkable proofs** (range and set-membership, BBS). Out of scope for v0.1.

Header-level selective disclosure, which would let a holder hide an event's subjects or sequence from a verifier, is deferred to v0.2. It would change how event ids are derived. For v0.1, pairwise DIDs and attested summaries cover most of the need.

## Completeness

A holder can hide bad events by not presenting them. Cryptography cannot fix that. The protocol offers a scoped claim: the holder declares a set of streams and DIDs, and an indexer signs a **completeness credential** ("as of block B, I found N events across these streams naming these DIDs") with checkpoints for those streams. The indexer can only count what it can read, so the holder must have granted it read access. Lenders decide how much that is worth. Events in streams outside the declared set remain possible. Identity-bound enumeration is a stronger option, defined in the full-disclosure profile below.

## Full-disclosure profile

An optional profile for verifiers who need completeness, such as a lender underwriting a large loan. It is opt-in per verifier and per request. It is never the default, and no event type or service may require it as a condition of using the protocol.

**What the holder proves**
1. Control of every DID in a declared set, by signing a challenge from the verifier.
2. Optionally, an attestation from an identity provider that the set is the complete list of DIDs the provider knows for this holder (identity-bound enumeration).

**What the verifier receives**
- The DID set and the attestation, if any.
- The decrypted events naming those DIDs, with the disclosures (and any document keys wrapped to the verifier) needed to read them, delivered as a presentation (see `10-artifacts.md`).
- Merkle inclusion proofs and anchor references for those events.

**Rules**
- A request MUST state its scope (DID set, time range, event types), its purpose and its expiry. The holder sees this before agreeing.
- Scope may be narrowed by time range or event family. The completeness claim then holds only within that scope.
- Disclosure is irreversible. Once a verifier has decrypted a payload, the protocol cannot make them forget it. Holder-side software SHOULD say so before the holder agrees.
- Verifiers SHOULD NOT ask for this profile when a presentation or an attested summary would do.
- A presentation reveals the decrypted inner envelope of each included event: its type, subjects and links, even for payload fields whose disclosures were not shared.

**Limits**
- Completeness covers only the DIDs in the declared set. A holder who has used pairwise DIDs the provider was never told about can still leave them out.
- The attestation is only as good as the identity provider's records and its willingness to be held to them.

## Erasure

Chain data holds nothing personal, and a host holds only ciphertext. Erasure means deleting ciphertext and keys, which leaves anything that remains unreadable. Copies a third party has already read, or kept with its wraps, are outside anyone's control. Records that local rules require be kept are kept by their issuer.

## Limits

These are stated plainly so nobody relies on more than the design gives.

**Event ids are stable and linkable.** An id appears in anchor logs and inclusion proofs, in `refs` between events, in presentations, bundles, delivery messages and receipts. Anyone who sees the same id in two places can connect the two sightings. A verifier who receives the same event from two holders learns that the two are connected. A host that stores a sealed event and later sees its id in a public batch learns the anchor time. An id reveals nothing about content, since it hashes salted commitments. Mitigations: present only what is needed, use pairwise DIDs and streams, anchor in shared batches, and keep batch manifests free of anything but opaque ids.

**What independent verification can and cannot establish.** See `03-signing-anchoring.md`.

**Public fork detection is lost.** With cleartext envelopes, anyone holding them could notice two valid events at one stream and sequence number, or a gap. With sealed events, only readers can. A verifier that needs fork-freedom can still ask the signer for salted `StreamCheckpoint` commitments, ask counterparties who hold the events, and ask for a completeness credential from an attester with read access. It cannot learn of a fork between events it cannot read. Blinded stream tags, which would restore public detection without revealing streams, are a possible later addition.

**No forward secrecy at rest, and revocation is not recall.** Key-agreement keys are long-lived. A later compromise of a private key exposes every wrap and sealed event captured earlier. Rotating a key, removing a device, ending a read grant or revoking a credential stops future use and cannot take back what was read or captured. After a compromise, assume exposure of everything wrapped to that key and captured by anyone. Rotating protects only later events. Re-wrapping what you still need to read restores your access and protects nothing already captured. Institutions should use relationship-scoped keys to limit the blast radius (`16-sealing-and-delivery.md`, Key scope and compromise).

**First-contact trust.** A key-agreement statement is only as trustworthy as the channel that delivered the DID it claims to belong to. See `16-sealing-and-delivery.md`.

**Host-enforced access control is trust.** A host that releases data under an authorisation reads what it filters, and nothing in the protocol makes it honour a scope or a revocation or forget what it read. See Access, authorisation and consent above.

**Quantum.** Key agreement under the current suite is exposed to harvest now, decrypt later. The intended migration is in `16-sealing-and-delivery.md`.

**Traffic and timing.** Hosts and inbox operators see when, how often, from where and how much, even though they cannot see what or between whom. Padding hides size, not timing or volume.

**Public settlement.** An on-chain payment is visible to everyone, with its counterparties and amount, whatever VCH does. Fresh or pairwise addresses reduce linkage, and privacy-preserving rails can be settlement methods where only a receipt reference is recorded. Choosing a settlement method is choosing its privacy.

**Anchoring.** A self-anchored batch publishes the anchorer's address, the time and the count. Individuals SHOULD anchor through shared batches.

## Consumer rights built in

Access (a subject holds wraps for its own records), correction (disputes), annotation (statements), portability (open format), restriction (authorisation revocation), erasure (limited by retention). Explanation of how a lender used the data is outside the protocol and belongs to local regulation.
