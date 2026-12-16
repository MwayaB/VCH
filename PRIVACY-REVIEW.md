# Privacy review: envelope metadata and relationship confidentiality

Status: **decided.** The owner accepted the recommendations in section 10 (U1 to U12) and added points to settle: key-agreement statements, wrap format, commitment-count hiding, verification limits, id linkability, multi-device recovery, delivery integrity, revocation limits, fork detection, and a review gate. The spec, schemas and decision log were updated (D44 to D57, `16-sealing-and-delivery.md`). This file is kept as the reasoning behind that change.

## 1. Summary

**The gap.** Payloads are encrypted, but every other field of an event is readable by anyone who holds the envelope: type, stream, sequence, subjects, refs, timestamps, signer, the number of committed fields. The spec says so (`06-privacy.md`, `10-artifacts.md`) and in places depends on it (`00-overview.md` and `06-privacy.md` describe indexers that follow streams). A host, indexer, backup provider or bundle recipient holding many envelopes can rebuild who dealt with whom, when, how often, and what happened next (invoice, payment, dispute, default declaration), without reading a single payload.

**The smallest coherent fix.** One structural change, plus the changes that make it work:

1. **Sealed events.** Events are stored and moved only in a *sealed form*: the existing signed envelope, encrypted whole, padded, and addressed by the event id. The inner envelope, its signature, the id, anchoring, the reducers and every payload schema stay as they are. Plaintext exists only at endpoints that are allowed to read.
2. **A per-event key, delivered privately** to each reader, never stored beside the sealed blob.
3. **Key-agreement key discovery**, which the spec currently leaves undefined.
4. **A delivery message** and a recipient inbox, in place of public per-event locators and DID-keyed discovery.
5. **Encrypted bundles at rest.**
6. **Read access only by key wrap**, which covers hosts, indexers, resolvers and bureaus.
7. **Anchoring and identifier guidance** (no contract change).

**Deferred on purpose:** header-level selective disclosure, blinded stream tags for public fork detection, metadata-hiding transport, private on-chain settlement. Each is listed in section 6 with the reason.

**What it costs.** Public third-party monitoring of stream structure goes away. A hosted service can only index or enforce disclosure scopes for data its user has chosen to let it read. There is more machinery (HPKE, padding, inboxes).

**What it keeps.** Independent verification, public anchoring, payload-level selective disclosure, portability and host-free operation all survive (section 7).

## 2. What leaks today

| Field or artefact | Who can see it now | What it reveals | Needed for verification? |
|---|---|---|---|
| `type` | Any envelope holder | The kind of act: invoice, payment, dispute, default declaration | Yes, reducers dispatch on it |
| `stream` | Same | One party to every relationship in it, and which events belong together | Yes, steps 4 and 5 |
| `seq`, `prev` | Same | Activity volume and order | Step 5 only |
| `signer`, `proofs[].kid` | Same | Who signed, including counterparties' acknowledgements | Yes, steps 3 and 4. Inherent |
| `subjects` | Same | Every party the event names: the relationship edge | No. Used for delivery and read access, not by any reducer |
| `refs` | Same | Links: this payment settles that invoice, this dispute targets that event | Yes, step 7 and reducers |
| `claimedAt` | Same | Timing at the signer's clock | No. Untrusted |
| `payloadCommitment.digests` | Same | Number of fields: a size and type fingerprint | Payload integrity |
| `id` | Same | Nothing: an opaque hash | Anchoring |
| Ciphertext length | Hosts, network | Rough event type and size | No |
| Key wraps with recipient key ids | Whoever stores them | The recipient set | Delivery |
| Locator records keyed by event or DID | Whoever serves them | Which host holds which events for which DID | No |
| Bundle manifest | Old host, new host, anyone it is sent through | Event list, credential types, issuers and subject DIDs, timing via anchors | Import |
| Anchor log | Everyone | Anchorer address, time, batch size, optional `uri` | Public by design |
| Settlement transactions on public chains | Everyone | Counterparty addresses and amounts | Outside VCH |

## 3. What must be preserved

1. **Independent verification** by any authorised reader, without trusting a host.
2. **Public anchoring**: existence-before-T, unchanged.
3. **Selective disclosure**: payload-level today, header-level if wanted.
4. **Portability**: leave a host with only a bundle.
5. **Host independence**: create, sign, store, export and verify with no host.
6. **Small-team implementable**, and **no new central party**.

## 4. Adversaries

| # | Adversary | Should learn after the change |
|---|---|---|
| A1 | Storage or hosting provider, passive | Opaque blobs by id, sizes in coarse buckets, when each arrived and from where. Not types, parties, links or streams |
| A2 | Indexer or analytics party | Nothing, unless the holder gives it read access |
| A3 | Backup or bundle recipient | Nothing beyond what the bundle's owner shares |
| A4 | Network observer | Traffic to hosts and inboxes. Not protected (section 8) |
| A5 | Public chain observer | Anchor roots, times and batch sizes. Not events, parties or links |
| A6 | An authorised verifier | Only what the holder presents. Still sees the signed headers of presented events |
| A7 | A counterparty | What it already holds. Onward disclosure is its own act |
| A8 | A compelled host | Ciphertext, and whatever read wraps the holder gave it |

## 5. Design space

I started from the requirements, not from a mechanism. These are the options considered for each concern and why one was chosen.

**Where to hide the metadata.**

| Option | Verdict |
|---|---|
| Encrypt at the host, host holds keys | Fails. The host reads everything, which is the threat |
| **Seal the whole signed envelope at the source** | Chosen. Hides everything from hosts, leaves verification untouched for readers, adds one layer |
| Remove or blind header fields in the signed object | Breaks verification. Steps 3 to 5 and 7 need those fields |
| Selective disclosure over header fields (the payload mechanism applied to the header) | Valuable, but protects against authorised verifiers, a different threat. Deferred (U4) |
| Metadata-hiding transport (mixnets, relays) | Real but separate. Out of protocol scope. Noted as residual |

**Key model.**

| Option | Verdict |
|---|---|
| **Random key per event, wrapped per recipient** | Chosen. Already the Phase A model, smallest blast radius on compromise, no state to synchronise |
| Per-stream or per-relationship key with ratchet | Fewer wraps, but adds state, ordering and revocation problems. Possible later optimisation |
| Group key schemes | More machinery than a small team should take on |

**Where wraps live.**

| Option | Verdict |
|---|---|
| Stored beside the sealed blob, with recipient key ids | Leaks the recipient set to whoever stores it |
| **Delivered privately to each recipient, who keeps their own** | Chosen. The stored blob carries no recipient information |

**Discovery and delivery.**

| Option | Verdict |
|---|---|
| Public index keyed by DID or subject | Defeats the purpose |
| **Recipient inbox, advertised by the recipient (DID service entry or relationship handshake), plus retrieval by unguessable id** | Chosen. Needs no registry and no host knowledge of relationships |
| Blinded mailbox ids derived per relationship | Better against traffic analysis, more design. Possible later |

**Fork detection (equivocation).**

| Option | Verdict |
|---|---|
| Cleartext headers let anyone spot two events at one stream and seq | This is lost when sealing. Accepted, with per-verifier checkpoints as the remaining defence |
| Blinded stream tags anchored beside each id | Restores public detection without revealing streams. More complexity. Deferred (U8) |

## 6. Recommended changes

Each change states the rule, then the reason.

### C1. Sealed events

A **sealed event** is the only form in which events are stored or transported outside the endpoints allowed to read them.

```json
{ "vchSealed": "0.1", "id": "urn:vch:evt:sha256:...", "ciphertext": "<base64url>" }
```

- `ciphertext` is the AEAD encryption of the canonical inner envelope, including its proofs, padded.
- The inner envelope is exactly the envelope defined today. Its id is still the hash of the canonical envelope without `id` and `proofs`. A reader decrypts, recomputes the id, and compares it with the sealed event's `id`. That check also defeats substitution of ciphertext.
- Cipher: ChaCha20-Poly1305 with a subkey `HKDF(K_e, "vch/envelope")`, a random 96-bit nonce, and associated data `"vch-sealed-0.1" || id`.
- Padding: Padmé, or fixed buckets, applied before encryption. Without it, ciphertext length distinguishes event types.
- Sealed events MUST use `payloadCommitment` with at least one decoy digest. This keeps the id unguessable and hides field counts. Events deliberately made public may use `payload` and stay unsealed.
- Implementations MAY keep plaintext locally. Sealing governs interchange and third-party storage.

*Reason.* It is the one change that removes the whole inventory in section 2 from hosts, indexers and backup providers at once, and it does so without touching signing, ids, anchoring or reducers.

### C2. Event key and private key delivery

- `K_e` is a random 256-bit key per event. Subkeys for the envelope, the payload and each document come from HKDF with distinct labels.
- Each reader gets `K_e` in an HPKE base-mode wrap: DHKEM(X25519, HKDF-SHA256), HKDF-SHA256, ChaCha20-Poly1305. The wrap carries no recipient identifier.
- Wraps are delivered with the delivery message (C4) and kept by each reader. They are not stored beside the sealed blob. The signer keeps its own, so it can re-wrap after a rotation (already specified in `01-events.md`).

*Reason.* Keeps the Phase A key model, and stops the stored artefact from naming its readers.

### C3. Key-agreement key discovery

The spec says "wrapped to the subject's key-agreement key" but never says how to get one. Today that cannot work for a `did:pkh` subject, because an account address is not a public key and secp256k1 is not an RFC 9180 KEM.

A recipient's X25519 key-agreement key is found by:
- **`did:key`:** derive X25519 from the Ed25519 key.
- **`did:web`:** the DID document's `keyAgreement` entry.
- **Any DID, including `did:pkh`:** a **key-agreement statement** exchanged in the relationship handshake, signed by the DID's own key, carrying the X25519 key and, optionally, an inbox endpoint.

Individuals SHOULD use a separate `did:key` per relationship, so this is mostly a derivation. `did:pkh` is then used where an on-chain identity is the point, such as settlement.

*Reason.* Without this, key delivery is undefined for the case the demo uses.

### C4. Delivery message and inbox

```json
{ "vchDelivery": "0.1", "id": "urn:vch:evt:sha256:...", "wrap": { "enc": "...", "ct": "..." }, "sealed": "<sealed event, inline>" }
```

- A delivery message holds exactly one recipient's wrap. It never reveals the other recipients.
- A recipient advertises an inbox: a DID `service` entry of type `VCHInbox`, or the endpoint given in the handshake. A host can run it. The recipient can run it.
- The spec defines the message and the privacy rules. The HTTP API belongs to a hosting profile (Phase C), not the core.

*Reason.* Replaces public discovery with something that needs no registry, and it is the smallest thing that makes "the signer MUST deliver to every subject" implementable under sealing.

### C5. Discovery without public indexes

- No public index keyed by DID, stream, subject or event type. Hosts address blobs by id. Retrieval by id is allowed, since ids are 256-bit hashes of salted contents.
- Locator records stay private to the holder. A DID document may publish an inbox and, optionally, the holder's host. It never publishes per-event locators.
- Holders build indexes locally. The "indexer" role in `00-overview.md` and `06-privacy.md` becomes an authorised reader.

### C6. Encrypted bundles at rest

Events in a bundle are already sealed. The manifest and the credentials are not: they list event ids, credential types, issuers and subject DIDs, and credentials carry personal attributes.

- A bundle sent through or stored with any third party MUST be encrypted: the ZIP is encrypted with a random bundle key wrapped to the owner with the C2 suite.
- A plain bundle is acceptable only on the owner's own device.

### C7. Anchoring

- No contract change.
- `uri` in the `Anchored` log SHOULD be empty unless the batch manifest is meant to be public.
- Individuals SHOULD anchor through shared batches. A self-anchored batch publishes the anchorer's address, the time and the count.
- Batch manifests are safe to publish only because ids are opaque.

### C8. Read access only by key wrap

- Hosts, indexers, resolvers and bureaus read what the holder wraps `K_e` to, and nothing else.
- Opening a dispute includes a wrap of the target and evidence to the named resolver.
- A host that releases data under a standing authorisation (`14-reducers.md`) must read what it filters, because the scope is by claim, family and date. That needs wraps, which the holder grants. Otherwise the holder's own software releases presentations.
- Verification reports list readers, next to the existing role overlaps.

### C9. Identifier hygiene

Individuals SHOULD use a separate DID and stream per relationship. Public identities, such as a merchant's `did:web`, remain public. Sealing keeps their customers hidden.

### C10. Verification

Verification gains a step 0: unseal. Steps 1 to 9 and the reducers are unchanged and run on the decrypted inner envelope. The report lists events that could not be read. Equivocation checks apply to events the verifier can read.

### Deferred

| Item | Why deferred |
|---|---|
| Header-level selective disclosure | Protects against authorised verifiers, not unauthorised holders. Needs a changed id derivation, and verification steps become conditional on what is disclosed. The existing mitigations (pairwise DIDs, attested summaries) cover most of the need. See U4 |
| Blinded stream tags | Restores public fork detection. More machinery, not required for correctness. See U8 |
| Metadata-hiding transport | Mixnets, relays, cover traffic. A separate problem, outside the protocol |
| Private on-chain settlement | The dominant remaining leak for on-chain payments. Better addressed in a settlement profile |

## 7. How the requirements survive

| Requirement | Effect |
|---|---|
| Independent verification | Any reader with the key decrypts and runs the same verification. Anyone can still check that an id is anchored and existed before T. A third party without keys can verify only that |
| Public anchoring | Unchanged. The leaf is the event id |
| Selective disclosure | Payload-level unchanged. Presentations contain the decrypted inner envelope of each presented event |
| Portability | A bundle holds sealed events, the owner's wraps and credentials, encrypted at rest. Any host can import it |
| Host independence | A host stores opaque blobs. Host-free operation is unchanged: plaintext locally, sealed only for exchange |

## 8. Trade-offs and residual leaks

**Lost: public monitoring of stream structure.** Today anyone with envelopes can spot two events at the same stream and sequence number, or a gap. After sealing only readers can. Verifiers needing fork-freedom ask for checkpoints and for events from the counterparties who hold them.

**Hosted services need read grants.** An indexer, a bureau feed or a hosted release service sees metadata if and only if the holder wraps keys to it. That is the intended consequence, and it moves a trust decision from the default to the holder's choice.

**Residual leaks sealing does not touch.**
- A host sees when a blob or delivery arrives, from where, and how much. Padding reduces size leakage only.
- An inbox host sees that a user receives events, and how often.
- Network observers see who talks to which host.
- Anchoring shows the anchorer's activity.
- Public settlement transactions show counterparties and amounts.
- The recipient, an authorised verifier and any counterparty keep whatever they read.
- A compelled holder, or one who gave a host read wraps, can be compelled to reveal content.
- A DID service entry reveals which host a holder uses.

**Cost.** HPKE, padding, an inbox, and bundle encryption. All are standard. None is novel cryptography. I haven't prototyped it, and the construction needs review by someone who does this for a living before it is called final.

## 9. Affected documents

| Document | Change |
|---|---|
| `00-overview.md` | New principle (relationship confidentiality). Terminology: sealed event, delivery, inbox. Data flow step 3. Indexer wording. Hosts and neutrality text |
| `01-events.md` | Envelope section gets the sealed form. "Delivery and custody" rewritten: delivery messages to inboxes, wraps not stored with blobs. `subjects` semantics. Public `payload` limited to intentionally public events |
| `02-schemas.md` | Sealed event and delivery message shapes. Decoy digests. Key-agreement statement. Presentation example unchanged |
| `03-signing-anchoring.md` | Sealing suite (HPKE, HKDF, ChaCha20-Poly1305, AAD, padding). Verification step 0. Anchoring privacy guidance. Equivocation scope |
| `04-identity.md` | Key-agreement key discovery. Pairwise DID and stream guidance strengthened. Handshake statement |
| `05-disputes.md` | Resolver read access on opening a dispute |
| `06-privacy.md` | Largest rewrite. Metadata threat model, layers, sealed form, authorisation enforcement and read grants, residual leaks. Remove "Envelopes are not encrypted" |
| `07-threat-model.md` | New adversary classes and rows: host, indexer, anchorer, network, compelled host |
| `08-services.md` | Services as authorised readers. No public indexes |
| `09-export-bundle.md` | Sealed events in bundles, bundle encryption, manifest sensitivity, wraps |
| `10-artifacts.md` | Sealed event and delivery message in the artefact table. Presentation versus sealed event. Remove the "envelopes are not encrypted" note |
| `13-claims-and-evidence.md` | Observers and evidence need read access. Authorisations and read grants |
| `14-reducers.md` | Input is decrypted events. Report lists unreadable events and readers. Equivocation scope. Enforcement text for authorisations |
| `15-hosts-and-locators.md` | Major change: hosts store opaque blobs, discovery without public indexes, inbox, L-rules, locator records private |
| `DECISIONS.md` | New decisions. D16, D17, D36 and D37 revised |
| `schemas/` | `sealed-event.schema.json`, `delivery.schema.json`, key-agreement statement, bundle manifest changes, fixtures, invalid cases |
| `examples/live-demo.md` | Link flow uses inbox and handshake. Show what a host holds |
| `contracts/Anchor.sol` | No change. A doc note on `uri` |
| Unchanged | `11`, `12` (a short note on settlement privacy aside), the payload schemas, the reducers' logic |

## 10. Unresolved decisions

| # | Question | Options | Recommendation |
|---|---|---|---|
| U1 | What gets sealed | All events / events with private payloads only | All, except events meant to be public. Simpler to reason about |
| U2 | Key model | Per event / per stream ratchet | Per event for v0.1 |
| U3 | Key-agreement discovery | Derivation plus handshake / require DID document entries | Derivation plus handshake. Works without any host |
| U4 | Header-level selective disclosure | In v0.1 / defer | Defer. If wanted later it changes id derivation, so decide before Phase B signing vectors are fixed. See below |
| U5 | Delivery | Inbox endpoint / relay network / peer to peer | Inbox endpoint. Message format in core, API in a hosting profile |
| U6 | Padding | MUST / SHOULD | MUST for sealed events, SHOULD for payload ciphertext |
| U7 | Algorithms | One suite / negotiate | One mandatory suite (HPKE X25519, HKDF-SHA256, ChaCha20-Poly1305), with a suite identifier so it can change |
| U8 | Public fork detection | Accept loss / blinded stream tags | Accept for v0.1, document, revisit |
| U9 | Bundle encryption | MUST at third parties / SHOULD | MUST at third parties |
| U10 | Host read access | By key wrap only / a new delegation type | Key wrap only. No new object |
| U11 | Anchor `uri` | Remove from the contract / SHOULD be empty | SHOULD be empty. No contract change |
| U12 | Pairwise streams for individuals | MUST / SHOULD | SHOULD |

**On U4.** If header selective disclosure ever matters, the signed object would carry salted digests of the header fields, as payloads do, and the id would be derived from those digests. That is a different id derivation, so it cannot be added later without a version bump. The alternative is to treat it as a v0.2 feature and accept that. My view is that it is the right call to defer, because a lender checking counterparty independence usually wants the counterparties visible, and the cases where a holder would want them hidden are covered by pairwise DIDs and attested summaries. It is your decision, and it is the only one here that is hard to reverse.

## 11. Changes to Phase A closure and Phase B scope

**Phase A closure.** Phase A stays reopened until the decisions above are made and the documents in section 9 are updated and re-checked. Items from `PHASE-A-CLOSURE.md` that need re-closing: 6 (bundle versus presentation), 7 (host independence and locators), and the identity item on key rotation (key-agreement keys). New items: P0 sealed events and key delivery, P0 key-agreement discovery, P1 delivery and inbox, P1 bundle encryption, P1 read access, P2 anchoring and identifier guidance. A new consistency check: no spec statement may assume plaintext envelopes on a host.

**Phase B scope.**
- Deliverable 1 (schemas) needs additions: sealed event, delivery message, key-agreement statement, bundle manifest updates, fixtures and invalid cases. Existing payload schemas stay.
- Deliverable 2 (core library) gains sealing: HPKE, HKDF, ChaCha20-Poly1305, padding, decoy digests. It needs real test vectors, which also settle U7.
- Deliverable 5 (bundles) gains bundle encryption. Deliverable 6 (disclosure) gains read grants and delivery.
- A hosting profile (inbox API) is added to Phase C, with the demo showing what a host can and cannot see.
- A cryptographic review is added as an explicit gate before the sealing vectors are called final.

## 12. Limits of this review

I haven't prototyped the construction. The cipher and HPKE choices are conventional, but the combination, the padding scheme and the key-agreement handshake need review by a cryptographer. This review concerns confidentiality of relationships. It does not address anonymity of senders or recipients at the network layer, and it is not legal advice on data-protection law.
