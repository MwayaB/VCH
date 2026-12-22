# 00. Overview

## Problem

Financial history is locked inside whichever institution observed it. People and small businesses with real commercial activity but no formal credit file cannot prove it, and switching providers resets them to zero. A central bureau fixes portability by creating a chokepoint. VCH instead makes history a set of signed, portable, independently checkable records.

## Conventions

MUST, MUST NOT, SHOULD, SHOULD NOT and MAY are used as in RFC 2119 and RFC 8174. Everything in `spec/` is normative unless a section is marked informal or draft. JSON shown in examples is illustrative unless the text says a field is required.

## Principles

1. **Events, not records.** Append only. Corrections reference what they correct.
2. **Claims, not truth.** Every event is a signed assertion. The protocol verifies who said what and when, and reports what it did not verify.
3. **Derived state.** Status comes from published reducers over events. Given the same events, policy and clock, reducers give the same output.
4. **Minimal public footprint.** On-chain: roots and timestamps. Everything else is encrypted or disclosed by choice.
5. **Evidence is optional and recorded per claim.** No event type requires supporting documents. Evidence and observations attach to specific claims. There is no event-level grade.
6. **Subject control.** The party an event names can read it, contest it, annotate it and take it elsewhere.
7. **No privileged interpreter.** No mandatory score, bureau or registry. Verifiers choose their own trust lists and policy.
8. **Standards, not inventions.** JSON, JSON Schema, JCS, JWS, DIDs, SD-JWT VC, CAIP.
9. **Small core, profiles on top.** Chains, payment rails, sectors and jurisdictions are profiles. The core refers to a chain only by its CAIP-2 id. EVM is the reference profile.
10. **Small-team implementable.** One signer library, one verifier library, one ten-line contract.
11. **Host independence.** Everything the protocol needs can be done without a host. Hosts are optional services (see `15-hosts-and-locators.md`).
12. **Relationship confidentiality.** Events are stored and moved only in sealed form. A host or other third party that holds them sees ciphertext, not event types, parties, links or streams (`16-sealing-and-delivery.md`).

## Terminology

| Term | Meaning |
|---|---|
| Event | A signed envelope in a stream. Only events are anchored |
| Obligation | One party (the obligor) owes another (the obligee) an amount on stated terms, in exchange for something else |
| Obligee, obligor | The party owed the money, and the party who owes it |
| Payer, payee | The two sides of one payment |
| Claim | A statement about an obligation or payment that evidence can support (`13-claims-and-evidence.md`) |
| Evidence | A recorded item that relates to a claim |
| Observation | A timestamped record that someone checked evidence by a stated procedure |
| Binding | A credential tying a DID to a legal identifier (`04-identity.md`) |
| Authority | The right to sign for an entity, granted by `AuthorityDelegated` |
| Authorisation | A holder's permission for a verifier to receive disclosures, granted by `AuthorisationGranted` |
| Anchor time | Block time of the earliest anchor of an event's batch. It is the event's time for validity checks |
| Policy | A verifier's trust lists and acceptance settings. Reducers take it as input (`14-reducers.md`) |
| Locator | A mutable hint for where content can be fetched. Never part of signed content |
| Host | A party that stores, serves, backs up or anchors content for someone else. Optional. It holds ciphertext |
| Sealed event | A signed inner envelope, padded and encrypted. The only form in which a host holds an event |
| Wrap | An event key encrypted to one recipient's key-agreement key |
| Reader | A party that holds a wrap for an event and can decrypt it |
| Delivery message | One recipient's wraps plus the sealed event, sent to the recipient's inbox |
| Inbox | An endpoint a recipient advertises for delivery messages |
| Key-agreement statement | A signed object listing a DID's key-agreement keys and inbox |

## Layers

| Layer | Responsibility | Standards |
|---|---|---|
| L0 Keys and identifiers | Who can sign as whom | DIDs (did:pkh, did:web, did:key), CAIP-2/10 |
| L1 Event envelope | Canonical, signed, linked assertion | JSON, JCS (RFC 8785), JWS (RFC 7515), EIP-712 |
| L2 Sealing and payload store | Sealed events, encrypted payload parts, key wraps | HPKE (RFC 9180), ChaCha20-Poly1305, HKDF, CIDs, SD-JWT-style disclosures |
| L3 Anchoring | Existence-before-T, tamper evidence | Merkle roots on any public chain; EVM is the reference profile |
| L4 Credentials | Identity, binding, authority, resolver, summaries | W3C VC 2.0 / SD-JWT VC, Bitstring Status List |
| L5 Interpretation | Reducers, claim status | This spec, deterministic |
| L6 Services | Verification, indexing, attestation, resolution, hosting | Open APIs, optional x402 |

## Streams, not a global ledger

Each signer (an individual, a business, a lender, a resolver) keeps its own stream: events numbered 0, 1, 2... each carrying the id of its predecessor. This gives gap and fork detection per signer without a shared database, and anyone can do the anchoring. Subject-centric views ("everything about this person") are built by the holder's own software, or by an indexer the holder has given read access to (`06-privacy.md`). They are a convenience, never a source of truth, and no public index exists.

## Data flow

1. Signer builds the payload, encrypts documents, stores ciphertext anywhere, computes commitments.
2. Signer builds the inner envelope, canonicalises it, derives the id, signs.
3. Signer seals the event under a fresh key and delivers the sealed event and each subject's wrap to that subject's inbox.
4. Anyone batches event ids into a Merkle tree and publishes the root via the anchor contract.
5. A reader, or a verifier given a presentation, opens the events and checks signatures, stream continuity, anchor and references, then reports claim status under its own policy.

## Scope

**In scope:** obligations and their fulfilment (invoices, agreements, loans, payments), evidence and observations about them, disputes, and the identity and authority credentials needed to verify them.

**Payments need no obligation.** A `PaymentRecorded` may reference an obligation event, or nothing. An unreferenced payment can carry an optional self-declared purpose tag (salary, gift, remittance, capital...). Interpreters treat it as unclassified. The protocol has no separate non-commercial event family.

**Out of scope:** scoring, legal judgments, KYC procedures, connecting to payment rails (the spec defines how their payments are cited and checked, not how to integrate with them), regulatory logic. Deployers apply local rules through profiles. Payroll and other domain event types are profiles.

## Neutrality

VCH defines formats and verification procedures. It operates no registry, verification service, score, identity service or storage. It is not a credit bureau, a payment provider, a custodian, an identity provider or a financial services provider. Hosts, attesters, observers and verifiers, including a licensed credit reference bureau, are separate parties, and one organisation may fill several roles. Verification reports disclose such overlaps where they are known (`14-reducers.md`). A bureau interprets claim status under its own regulator's rules. VCH does not decide what is eligible for credit assessment. Products built on VCH, such as a point-of-sale system or a consumer app, are separate from this specification. The specification stays neutral between them, including any built by its author.

## Roles

Roles come from what a party does, not from what kind of entity it is. Individuals and businesses are the same kind of party, and one party often holds several roles: a business is an issuer when it sells and a payer when it buys.

- **Issuer:** signs an event that asserts an obligation. An invoice issuer is the obligee.
- **Payer:** settles an obligation, and signs the payment that references it.
- **Verifier:** checks a presentation in order to rely on it: a lender, a regulator, a counterparty. A verifier is not a side of the transaction.
- **Observer:** checks evidence and records the result. An attester, or a verifier in its own report.
- **Attester:** signs credentials or statements about identities or events (identity providers, KYC providers, statement importers, auditors).
- **Resolver:** rules on disputes under a verifiable authority credential.
- **Representative:** signs for an entity under a delegation.
- **Host:** stores, serves or anchors sealed events and relays delivery messages on a party's behalf. It holds ciphertext.
- **Reader:** holds a wrap for an event. A host, indexer or resolver becomes one only if the holder gives it a wrap.
- **Custodian:** a host or other party that holds a key and signs under a delegation with role `custodian`.

An obligee and an obligor are the two parties to an obligation. A financial institution is a party when it originates a loan, and a verifier when it assesses one. Trade credit between businesses is expressed through invoice terms, not loan events.

## Participants and incentives

| Role | Why issue, verify or maintain records | Friction |
|---|---|---|
| Issuers (individuals or businesses that issue invoices) | Faster payment, tax-ready records, access to finance | Integration effort. Ship plugins for billing and payment apps, and hosted signers for low-capacity issuers |
| Payers (those who settle invoices) | A commercial history that was previously invisible or untracked, proof of payment, bargaining power over providers | Key management. Many payers will have no wallet at first |
| Verifiers (lenders, revenue authorities, regulators, counterparties) | Lenders: cheaper underwriting of thin-file customers and independent verification. Authorities: better commercial records and an auditable dispute trail | Fear of losing a data moat. Access to personal history only by consent or a statutory route |
| Attesters and resolvers (identity and KYC providers, statement importers, dispute resolvers) | Fees for attestations and rulings | Liability; scoped assurance levels |
| Hosts and developers (storage, anchoring, indexing, apps, data services) | Open rails, no permission needed, paid per call | Stable schemas |

**Feedback loop.** Invoices and payments produce evidence at near-zero marginal cost. Evidence lowers screening cost for lenders. Cheaper credit raises transaction volume. More volume produces more evidence. The loop only starts if the economic actors themselves benefit. Issuers get tax-ready records. Payers get a commercial history that was previously invisible or untracked. A payer only gains that if the issuer records the transaction, so tooling should lead with invoicing and tax-ready exports.
