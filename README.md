# VCH: Verifiable Commercial History

An open, royalty-free draft standard for portable, independently verifiable commercial and financial history, built on public EVM chains.

> **Status:** v0.1 draft (protocol spec). Reference implementation and demo are next. The name is a placeholder.

## The idea

- Every economic fact is a **signed event**: a claim by one signer. Nothing is overwritten. Corrections and disputes are new events that reference old ones.
- Each signer keeps a hash-chained **stream**. Batches of event ids are committed on-chain as **Merkle roots**. The chain proves *existed before T* and *unaltered*, nothing else.
- Documents and payloads live **off-chain and encrypted**. Provenance is a hash chain: document, event, Merkle root, on-chain log.
- **State is derived** (paid, overdue, defaulted, disputed) by deterministic reducers over events. Anyone can recompute it.
- Holders **present** chosen events or attested summaries. Lenders apply their own models. There is no protocol-level score.
- Supporting evidence is **always optional**. Evidence grades are derived from whatever exists; nothing is demanded.

## Repo map

| Path | Contents |
|---|---|
| `spec/00-overview.md` | Principles, layers, scope, incentives |
| `spec/01-events.md` | Envelope, event taxonomy, lifecycles, evidence grades |
| `spec/02-schemas.md` | Canonical shapes for core events |
| `spec/03-signing-anchoring.md` | Canonicalisation, signatures, Merkle tree, anchor contract, document provenance, verification algorithm |
| `spec/04-identity.md` | Identifiers, wallet and identity proofs, key recovery |
| `spec/05-disputes.md` | Dispute events, rules, resolver authority |
| `spec/06-privacy.md` | Encryption, selective disclosure, completeness |
| `spec/07-threat-model.md` | Assumptions and threats |
| `spec/08-services.md` | Service layer and optional x402 profile |
| `spec/09-export-bundle.md` | Portable export format for moving history between hosts |
| `spec/10-artifacts.md` | Envelopes, bundles, requests, responses and presentations, and how they differ |
| `spec/11-settlement-methods.md` | How payments are cited and graded for on-chain, mobile money, bank and cash settlement |
| `spec/12-receipts.md` | Tax-authority receipts as event-level evidence |
| `examples/live-demo.md` | Plan for the end-to-end live demo |
| `DECISIONS.md` | Decision log and open questions |
| `contracts/Anchor.sol` | The only on-chain component |
| `schemas/` | JSON Schemas (Phase B) |

## Roadmap

- [x] Phase A: protocol specification
- [ ] Phase B: JSON Schemas, signer and verifier library, reducers, dispute flows, tests (TypeScript)
- [ ] Phase C: demo (invoice, payment, anchor, proof of history, lender verification, dispute)

## License

Apache-2.0
