# VCH — Verifiable Commercial History

An open, royalty-free protocol for representing, verifying and exchanging economic activity across organisational boundaries.

> **Status:** v0.1 draft (protocol specification). Reference implementation and live demonstration in development. The name is a placeholder.

## The proposition

Economic activity is recorded across accounting systems, payment networks, payroll platforms and institutional databases. These records are useful within their respective environments but are not inherently interoperable, independently verifiable or portable.

VCH provides a common evidence layer for economic events, making economic activity machine-legible.

It defines how events are structured, signed, linked, verified, stored and selectively disclosed, allowing independently operated systems to exchange and consume verifiable commercial histories without requiring a shared platform or trusted intermediary.

## What it enables

Verifiable economic histories can support automation across organisational boundaries, including:

- **Accounting:** Invoice and payment reconciliation across different systems.
- **Procurement:** Supplier verification and commercial history.
- **Credit:** Evidence-based assessment of business activity and payment behaviour.
- **Payroll:** Portable employment and income histories.
- **Auditing and compliance:** Independent verification of commercial records.
- **AI and automation:** Software agents that consume verified economic evidence to coordinate commercial workflows.

These are potential applications built on the protocol, not services provided by VCH itself.

## How it works

VCH provides mechanisms for:

- **Events:** Structured representations of economic activity and relationships.
- **Signing:** Cryptographic attribution and authenticity.
- **Evidence:** Supporting documents, attestations and provenance.
- **Anchoring:** Merkle commitments to public EVM-compatible blockchains.
- **Reducers:** Deterministic derivation of commercial state from verified events.
- **Privacy:** Encryption and selective disclosure.
- **Portability:** Exportable histories that can move between independent hosts.

VCH is not an accounting system, payment network, credit bureau or centralised registry. It complements existing infrastructure rather than replacing it.

Cryptographic verification establishes authenticity and integrity, not necessarily the truth of an underlying claim.

## Live demonstration

The planned end-to-end demonstration follows a single commercial transaction:

**Invoice → Payment → Signing → Anchoring → History retrieval → Independent verification**

The objective is to demonstrate how economic events can form a portable, independently verifiable commercial history.

See [`examples/live-demo.md`](examples/live-demo.md).

## Specification

| Path | Contents |
|---|---|
| [`spec/`](spec/) | Protocol specification, covering events, schemas, identity, signing, evidence, privacy, disputes, settlement, reducers and hosting. |
| [`contracts/Anchor.sol`](contracts/Anchor.sol) | On-chain anchoring contract. |
| [`schemas/`](schemas/) | JSON Schemas (Phase B). |
| [`DECISIONS.md`](DECISIONS.md) | Decision log and open questions. |
| [`PHASE-A-CLOSURE.md`](PHASE-A-CLOSURE.md) | Protocol specification phase closure. |
| [`PHASE-B-SCOPE.md`](PHASE-B-SCOPE.md) | Schemas and tooling scope. |
| [`examples/live-demo.md`](examples/live-demo.md) | End-to-end demonstration plan. |

## Development

- **Phase A — Protocol specification:** Closed. See [`PHASE-A-CLOSURE.md`](PHASE-A-CLOSURE.md).
- **Phase B — Schemas and tooling:** Next implementation phase. See [`PHASE-B-SCOPE.md`](PHASE-B-SCOPE.md).
- **Live demonstration:** In development.

## Contributing

Technical reviews, implementation experiments and contributions are welcome, particularly around event modelling, accounting integrations, evidence verification, privacy, independent hosting and cross-organisational automation.

Consult [`DECISIONS.md`](DECISIONS.md) before proposing substantial protocol changes.

## License

Intended licensing:
- Specification: CC0-1.0.
- Code: Apache-2.0.
- Royalty-free implementation commitment.