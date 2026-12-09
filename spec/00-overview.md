# 00. Overview

## Problem

Financial history is locked inside whichever institution observed it. People and small businesses with real commercial activity but no formal credit file cannot prove it, and switching providers resets them to zero. A central bureau fixes portability by creating a chokepoint. VCH instead makes history a set of signed, portable, independently checkable records.

## Principles

1. **Events, not records.** Append only. Corrections reference what they correct.
2. **Claims, not truth.** Every event is a signed claim. The protocol verifies who said what and when, and reports what it did not verify.
3. **Derived state.** Status comes from published reducers over events.
4. **Minimal public footprint.** On-chain: roots and timestamps. Everything else is encrypted or disclosed by choice.
5. **Evidence is optional.** No event type requires supporting documents. Grades reflect what exists.
6. **Subject control.** The party an event names can read it, contest it, annotate it and take it elsewhere.
7. **No privileged interpreter.** No mandatory score, bureau or registry. Verifiers choose their own trust lists.
8. **Standards, not inventions.** JSON, JSON Schema, JCS, JWS, DIDs, SD-JWT VC, CAIP.
9. **Small core, profiles on top.** Chains, payment rails, sectors and jurisdictions are profiles. The core refers to a chain only by its CAIP-2 id. EVM is the reference profile.
10. **Small-team implementable.** One signer library, one verifier library, one ten-line contract.

## Layers

| Layer | Responsibility | Standards |
|---|---|---|
| L0 Keys and identifiers | Who can sign as whom | DIDs (did:pkh, did:web, did:key), CAIP-2/10 |
| L1 Event envelope | Canonical, signed, linked claim | JSON, JCS (RFC 8785), JWS (RFC 7515), EIP-712 |
| L2 Payload store | Encrypted documents and fields | CIDs, HPKE (RFC 9180), SD-JWT-style disclosures |
| L3 Anchoring | Existence-before-T, tamper evidence | Merkle roots on any public chain; EVM is the reference profile |
| L4 Credentials | Identity, authority, resolver, summaries | W3C VC 2.0 / SD-JWT VC, Bitstring Status List |
| L5 Interpretation | Reducers, evidence grades | This spec, deterministic |
| L6 Services | Verification, indexing, attestation, resolution | Open APIs, optional x402 |

## Streams, not a global ledger

Each signer (an individual, a business, a lender, a resolver) keeps its own stream: events numbered 0, 1, 2... each carrying the id of its predecessor. This gives gap and fork detection per signer without a shared database, and anyone can do the anchoring. Subject-centric views ("everything about this person") are built by **indexers** that follow streams naming a subject. Indexers are a convenience, never a source of truth.

## Data flow

1. Signer builds the payload, encrypts documents, stores ciphertext anywhere, computes commitments.
2. Signer builds the envelope, canonicalises it, derives the id, signs.
3. Envelope goes to the named counterparties and subjects, with a wrapped decryption key.
4. Anyone batches event ids into a Merkle tree and publishes the root via the anchor contract.
5. A verifier takes events plus inclusion proofs and checks signatures, stream continuity, anchor, lifecycle rules, then reports status and evidence grade.

## Scope

**In scope:** obligations and their fulfilment (invoices, agreements, loans, payments), disputes, and the identity and authority attestations needed to verify them.

**Payments need no obligation.** A `PaymentRecorded` may reference an invoice or agreement, or nothing. An unreferenced payment can carry an optional self-declared purpose tag (salary, gift, remittance, capital...). Interpreters treat it as unclassified evidence. The protocol has no separate non-commercial event family.

**Out of scope:** scoring, legal judgments, KYC procedures, connecting to payment rails (the spec defines how their payments are cited and graded, not how to integrate with them), regulatory logic. Deployers apply local rules through profiles.

## Roles

Roles come from what a party does in a transaction, not from what kind of entity it is. Individuals and businesses are the same kind of party, and one party often holds several roles: a business is an issuer when it sells and a payer when it buys.

- **Issuer:** creates the invoice and is usually the payee.
- **Payer:** settles the invoice, and signs the payment that references it.
- **Verifier:** checks a presentation in order to rely on it: a lender, a regulator, a counterparty. A verifier is not a side of the transaction.
- **Attester:** signs statements about events or identities (identity providers, statement importers, auditors).
- **Resolver:** rules on disputes under a verifiable authority credential.
- **Host:** stores, anchors or serves events on a party's behalf.

An issuer and a payer are the two parties to a transaction. A financial institution is a party when it originates a loan, and a verifier when it assesses one. Trade credit between businesses is expressed through invoice terms, not loan events.

## Participants and incentives

| Role | Why issue, verify or maintain records | Friction |
|---|---|---|
| Issuers (individuals or businesses that issue invoices) | Faster payment, tax-ready records, access to finance | Integration effort. Ship plugins for billing and payment apps, and hosted signers for low-capacity issuers |
| Payers (those who settle invoices) | A commercial history that was previously invisible or untracked, proof of payment, bargaining power over providers | Key management. Many payers will have no wallet at first |
| Verifiers (lenders, revenue authorities, regulators, counterparties) | Lenders: cheaper underwriting of thin-file customers and independent verification. Authorities: better commercial records and an auditable dispute trail | Fear of losing a data moat. Access to personal history only by consent or a statutory route |
| Attesters and resolvers (identity providers, statement importers, dispute resolvers) | Fees for attestations and rulings | Liability; scoped assurance levels |
| Hosts and developers (storage, anchoring, indexing, apps, data services) | Open rails, no permission needed, paid per call | Stable schemas |

**Feedback loop.** Invoices and payments produce evidence at near-zero marginal cost. Evidence lowers screening cost for lenders. Cheaper credit raises transaction volume. More volume produces more evidence. The loop only starts if the economic actors themselves benefit. Issuers get tax-ready records. Payers get a commercial history that was previously invisible or untracked. A payer only gains that if the issuer records the transaction, so tooling should lead with invoicing and tax-ready exports.
