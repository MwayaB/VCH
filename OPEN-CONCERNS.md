# Open concerns

Recorded while finalising Phase A. These are not decisions and they change nothing in the specification. Each should be settled in the place named, before the thing it affects ships. None blocks starting product development, but the first four affect the POS directly.

| # | Concern | Why it matters | Where to settle it |
|---|---|---|---|
| 1 | **Offline POS.** Sealing, delivery and key-agreement lookups assume connectivity. A POS that is offline needs to queue deliveries, hold the latest statement for returning customers, and anchor later | Shops lose connectivity. Without a defined offline behaviour, implementations will diverge | A POS profile, and the core library's delivery queue |
| 2 | **Customer without a wallet or app at the counter.** First contact needs a DID, a statement and an inbox. A QR code or link flow is implied, not specified | The common case for a small merchant | The consumer product and the hosting profile |
| 3 | **Who runs the customer's inbox at first.** The demo uses the merchant's host. That host sees arrival times and volume for the customer | A privacy and neutrality question for the product, not the protocol | Hosting profile and product design |
| 4 | **Inbox flooding and abuse.** Inbox policy is outside the protocol (I6) | Public endpoints attract spam | Hosting profile |
| 5 | **EIP-712 typed-data definition.** `16` describes the statement signature informally: `KeyAgreement { string statementDigest }` in a named domain | Implementations need the exact type string and domain fields, or signatures will not interoperate | Test vectors, before gate 2 |
| 6 | **Padding edge cases.** Padmé with a 256-byte floor is specified, but the boundary behaviour at small and very large lengths is only checked by vectors | Off-by-one errors here break interoperability and can leak size | Test vectors |
| 7 | **`age` dependency.** Bundles rely on age v1 and its streaming construction | A third-party format, and its post-quantum story is not settled | Cryptographic review |
| 8 | **Wrap fan-out.** A statement can list 16 keys, and one wrap is sent per key. Large recipients cost more bandwidth | Cost at institutional scale | Core library measurements |
| 9 | **Statement `inbox` reveals a host.** Every counterparty that receives a statement learns which host the holder uses | A minor linkability point | Product design |
| 10 | **Institutions' public DIDs.** A business using `did:web` as its relationship identifier is identifiable to every counterparty and to anyone who sees an anchor-linked id | Relationship scoping helps keys, not the DID | Product design |
| 11 | **Anchor timing correlation.** A host that sees a sealed event and later its id in a public batch learns the anchor time | Already documented as id linkability. The mitigation is operational | Anchoring service design |
| 12 | **Data protection law.** A host that holds ciphertext may still be a processor of personal data. Retention, deletion and cross-border rules are untested | Legal exposure for hosting products | Local counsel |
| 13 | **Cap on committed fields.** The digest list stops at 256, so 255 real fields. Documents with many line items sit in `documents` and `lines`, which are single fields | Probably fine. Worth a test with a large invoice | Test vectors |
| 14 | **Key recovery usability.** The recovery key is a safeguard people tend to lose or never create | Total key loss means lost history | Consumer product |
| 15 | **Statement schema is classical-only today.** `kem` is fixed to `X25519`. The post-quantum approach needs new `kem` identifiers and a statement that lists keys per suite | The change must be additive, so existing statements keep validating | Schema versioning, when the post-quantum suite is specified |
