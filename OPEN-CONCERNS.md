# Open concerns

Recorded while finalising Phase A. These are not decisions and they change nothing in the specification. Each names the place where it should be settled.

## The three layers

Concerns are sorted by the layer they belong to, because different people settle them in different places.

| Layer | What it is | Owned by |
|---|---|---|
| Protocol | The VCH specification, the schemas and the reference libraries. Open and neutral between products | The standard |
| Live demo | A reference demonstration on a testnet, with synthetic data and labelled mocks (`examples/live-demo.md`). Not a service and not a product | The demo |
| Products | Consumer apps built on the protocol and its libraries. Separate from the specification and from the demo | Whoever builds them, including the author |

Nothing in a product's behaviour is a requirement of the protocol. Nothing the demo chooses is a recommendation for a product. The specification stays neutral between products, including any built by its author.

## Protocol

| # | Concern | Why it matters | Where to settle it |
|---|---|---|---|
| P1 | **EIP-712 typed-data definition.** `16` describes the statement signature informally: `KeyAgreement { string statementDigest }` in a named domain | Implementations need the exact type string and domain fields, or signatures will not interoperate | Test vectors, before gate 2 |
| P2 | **Padding edge cases.** Padmé with a 256-byte floor is specified, but the boundary behaviour at small and very large lengths is only checked by vectors | Off-by-one errors here break interoperability and can leak size | Test vectors |
| P3 | **`age` dependency.** Bundles rely on age v1 and its streaming construction | A third-party format, and its post-quantum story is not settled | Cryptographic review |
| P4 | **Wrap fan-out.** A statement can list 16 keys, and one wrap is sent per key. Large recipients cost more bandwidth | Cost at institutional scale | Core library measurements |
| P5 | **Anchor timing correlation.** A host that sees a sealed event and later its id in a public batch learns the anchor time | Already documented as id linkability. The mitigation is operational | Anchoring service design |
| P6 | **Cap on committed fields.** The digest list stops at 256, so 255 real fields. Documents with many line items sit in `documents` and `lines`, which are single fields | Probably fine. Worth a test with a large invoice | Test vectors |
| P7 | **Statement schema is classical-only today.** `kem` is fixed to `X25519`. The post-quantum approach needs new `kem` identifiers and a statement that lists keys per suite | The change must be additive, so existing statements keep validating | Schema versioning, when the post-quantum suite is specified |
| P8 | **Offline operation of an implementation.** Sealing, delivery and statement lookup assume connectivity. The spec has retry rules (`16`, I5) and allows signing offline and anchoring later, but does not say how a device holds the latest statements or queues deliveries while offline | Libraries will diverge without a stated behaviour | The core library, and a hosting profile if needed |
| P9 | **Inbox flooding and abuse.** Inbox policy is outside the protocol (`16`, I6) | Public endpoints attract spam | Hosting profile |

## Live demo

| # | Concern | Why it matters | Where to settle it |
|---|---|---|---|
| D1 | **The buyer's first inbox is at Host A**, so Host A sees the buyer's arrival times and volume. The demo does this on purpose and shows it in its observability exhibit | It is a demo choice, not a design for any product | `examples/live-demo.md` |
| D2 | **The demo reaches the buyer by a link in a browser.** It does not exercise an in-person first contact, and it does not exercise offline operation | The demo cannot be cited as evidence that either works | `examples/live-demo.md` |
| D3 | **Mocks stand in** for the authority, the KYC provider, the bureau and the resolver | The demo says nothing about real integrations | `examples/live-demo.md` (already out of scope) |

## Products (consumer apps)

| # | Concern | Why it matters | Where to settle it |
|---|---|---|---|
| X1 | **Offline** VCH requires a means to send events to a blockchain as such offline implementations need to queue deliveries, hold the latest statement for returning customers, and anchor later | Internet constrained environments| The consumer product, using the library behaviour settled in P8 |
| X2 | **Customer without a wallet or app at the counter.** First contact needs a DID, a statement and an inbox. A QR code or link flow is the likely route | The common case for a small merchant | The consumer product, and a hosting profile |
| X3 | **Who runs a customer's inbox at first.** A merchant's host would see the customer's arrival times and volume | A privacy and neutrality question for the product | Product design |
| X4 | **A statement's `inbox` reveals a host.** Every counterparty that receives a statement learns which host the holder uses | A minor linkability point | Product design |
| X5 | **Institutions' public DIDs.** A business using `did:web` as its relationship identifier is identifiable to every counterparty and to anyone who sees an anchor-linked id | Relationship scoping helps keys, not the DID | Product design |
| X6 | **Data protection law.** A host that holds ciphertext may still be a processor of personal data. Retention, deletion and cross-border rules are untested | Legal exposure for hosting products | Local counsel |
| X7 | **Key recovery usability.** The recovery key is a safeguard people tend to lose or never create | Total key loss means lost history | Consumer product |
