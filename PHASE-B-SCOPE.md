# Phase B scope

Status: in progress. Phase A was signed off (`PHASE-A-CLOSURE.md`). Deliverable 1, the schemas, is done.

Goal: a minimal, conformant reference implementation of the core, small enough for one independent team, with test vectors that let another team implement the same standard and check against them.

## Deliverables

| # | Deliverable | Source of truth | Acceptance |
|---|---|---|---|
| 1 | Normative JSON Schemas in `schemas/`: envelope, every payload in `02-schemas.md`, sealed event, wrap, delivery message and receipt, key-agreement statement, credential claims, request, response, presentation, bundle manifest, policy, verification report | `02`, `04`, `09`, `10`, `14`, `16` | Every example in the spec validates. Every invalid example fails |
| 2 | Core library: JCS canonicalisation, event ids, signing and verification (EdDSA, ES256K, EIP-712), Merkle trees and inclusion proofs, salted payload commitments with padding and decoys, disclosures, and sealing: HPKE wraps, HKDF subkeys, ChaCha20-Poly1305, Padmé | `01`, `02`, `03`, `16` | Test vectors pass. No network needed |
| 3 | Deterministic reducers and the verification report | `14`, `13` | Same events, policy and clock give byte-identical reports. Vectors run under `permissive`, `standard` and `strict` |
| 4 | Identity library: credential verification (SD-JWT VC, holder binding, status lists), delegation chains, key rotation and succession, binding evaluation | `04` | Vectors cover expiry, retroactive and forward-only revocation, succession, custody |
| 5 | Export and import: full and hosting exports, age encryption, ZIP transport, snapshots, re-verification, re-wrapping and recovery, host-free round trip | `09`, `15`, `16` | Export on one implementation, verify offline on a second. A hosting export reveals nothing to the host |
| 6 | Disclosure and delivery: key-agreement statements, delivery messages and receipts, requests, responses, presentations, authorisation handling, standing-access checks, read grants | `10`, `06`, `02`, `16` | A presentation verifies, a presentation outside a grant is refused, a revoked grant stops future releases, a replayed delivery is a no-op |
| 7 | Dispute and correction flows: open, respond, evidence, resolve with each effect, appeal, supersession | `05`, `14` | Each effect has a vector. Disputed state is never reported as adverse |
| 8 | EVM reference profile: the anchor contract, an anchor publisher, an `evm/tx-check` procedure, finality by depth | `03`, `11`, `contracts/` | Passes on a local chain and on a testnet |
| 9 | Command-line tool for host-free use: keygen, sign, commit, anchor, export, verify | `15` | The whole lifecycle runs with no host |
| 10 | Conformance suite and test vectors, language-neutral JSON files | all | Documented format. Vectors are the primary artefact |

## Conformance test vectors

Each vector is a JSON file: inputs (events, credentials, policy, clock, snapshots), and expected outputs (verification report, derived state, or the failing check). Categories:

- canonicalisation and ids
- signatures per suite
- Merkle proofs and anchor checks
- stream integrity, equivocation, key rotation and grace
- obligation state: links, conflicts, retroactive invoices, credits, refunds
- claim status: assertions, corroboration, observations, freshness, contradiction
- disputes and every effect
- identity: binding, revocation semantics, delegation depth and scope, custody, succession
- authorisations: active, expired, revoked, out of scope
- bundles: round trip, tampering, stale snapshots
- presentations: disclosure, binding to the request, replay
- host independence: the offline round trip

## Technical approach

TypeScript, ES modules. `@noble/curves` and `@noble/hashes`, `jose`, Ajv, Vitest. Solidity with Foundry or Hardhat for the contract. A package per concern (`core`, `reducers`, `identity`, `bundle`, `disclosure`, `chain-evm`, `cli`), no dependency on any host, and no network access inside the core packages.

## Extensibility to preserve

- Namespaced event types, claims, evidence kinds, observation procedures, settlement methods and credential types, registered by profile.
- A profile mechanism: a schema set, vectors and a document, with no change to the core.
- Role-neutral claims, so employment, rent, tuition and other domains add events without new core claims.
- Chain profiles beyond EVM.

## Gates before production

Three gates apply before anything is relied on in production. All three stay.

1. **Independent cryptographic review** of `16-sealing-and-delivery.md`: the suite, the key schedule, context binding, padding, key-agreement statements and the bundle construction. Any later suite, including a post-quantum one, passes the same gate.
2. **Adversarial test vectors**, language-neutral, from at least two independent implementations: tampered ciphertext, swapped ids, wraps replayed across events, cross-suite confusion, stale and replayed statements, forged receipts, flooded and reordered inboxes, truncated padding, duplicate and unsorted digests, wrong-key and retired-key wraps, plus positive vectors for every sealing and delivery step.
3. **Opacity demonstration**: a recording of everything a storage provider and an inbox operator receive during a full lifecycle contains no event type, DID, stream, sequence number, ref or timestamp from inside an event, and the demo prints what storage, inbox operators and an authorised verifier each actually saw (`15-hosts-and-locators.md`, `examples/live-demo.md`).

**Schema tests are not evidence of cryptographic correctness.** They check structure. Passing them says nothing about whether the sealing construction is secure or correctly implemented. Only the three gates above do.

## Not in the initial implementation

- Payroll, employment, rent or any other domain profile. The model accommodates them, and they are built after the core is stable.
- Real MRA integration, real mobile money or bank integrations. The reference profiles are tested with mocks.
- Invoice assignment (BNPL, factoring), zero-knowledge or BBS proofs, non-EVM chain profiles.
- Header-level selective disclosure, blinded stream tags, metadata-hiding transport, private on-chain settlement.
- Hosting services, a second production host, user interfaces, and wallets. Phase C builds a minimal second host and a demo front end.
- Products. A POS, consumer apps and similar are built separately on the libraries. They are not specified here, and the live demo is not one.
- Any scoring, bureau function, KYC procedure or payment initiation.

## Order of work

1. Schemas and the core library, with canonicalisation and signing vectors.
2. Merkle trees, anchors and the EVM profile.
3. Reducers and the verification report.
4. Identity and credentials.
5. Bundles, presentations, authorisations, and the host-free round trip.
6. Disputes and corrections.
7. The CLI and the conformance suite packaging.

Each step ships its vectors before the next begins.

## Progress

| # | Deliverable | State |
|---|---|---|
| 1 | JSON Schemas | Done, including sealing and delivery (D44 to D54). `schemas/` has 15 schemas, an event-type registry, 101 valid fixtures, 121 invalid cases and 5 semantic cases. `npm test` in `schemas/` validates every spec example, every fixture, and rejects every invalid case |
| 2 to 10 | Everything else | Not started |
