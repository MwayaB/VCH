# Live demo plan (Phase C)

Status: plan. Nothing here is implemented yet.

The public demo follows a complete commercial lifecycle: a merchant issues an invoice, the buyer receives a link and can accept, pay or dispute it, and both parties contribute evidence and responses. Every action is a signed, independently attributable event. The buyer then onboards onto an independent VCH host, which establishes a portable history that a licensed credit reference bureau could eventually consume with the buyer's authorisation.

## Ground rules

- **Synthetic only.** Testnet, demo token, invented people and businesses. No real money, no real personal data, and no real invoices.
- **A demonstration, not a service.** The demo operator holds no buyer keys and takes custody of nothing.
- **Mocks are labelled.** The resolver, the authority, the KYC provider and the bureau are mocks. No real authority or licensed bureau takes part.
- **Not a product.** A POS or a consumer app is a separate product built on the protocol. Nothing in the demo is a requirement on one, and the demo's choices (for example the buyer's first inbox at Host A) are not recommendations for one.
- **Two independent hosts.** Host A serves the merchant. Host B is a separate implementation that the buyer moves to.

## Setup

- Chain: the Gnosis Chiado testnet, with `contracts/Anchor.sol`.
- Token: a demo-only kwacha ERC-20, with value assumed to track MWK 1:1 by labelling only. Invoices are denominated in the token's CAIP-19 asset id.
- Gas: the buyer holds no gas token. The buyer signs an EIP-3009-style transfer authorisation and Host A submits it and pays the gas.
- Parties: merchant (obligee), buyer (obligor and payer), resolver (mock), authority (mock, optional), KYC provider (mock), bureau (mock verifier).

## Lifecycle

**1. Issue.** The merchant creates an invoice and issues it (`InvoiceIssued`). Optionally the mock authority registers a fiscal receipt and the merchant records it as evidence for `fiscal.registered`. Event ids are batched and anchored.

**2. The link.** The buyer opens the invoice link. Viewing creates no event. On the first action the buyer's browser creates a fresh `did:key` for this relationship, with a signing key and a key-agreement key, and answers the merchant's `challenge` with a key-agreement statement naming an inbox at Host A. Host A never holds the private keys.

**3. Respond.** The buyer accepts (`ObligationAccepted`), rejects (`ObligationRejected`), or disputes. Acknowledging receipt without accepting is not a separate claim and has no event.

**4. Pay.** The buyer pays in the demo token and signs `PaymentRecorded` with a `settles` ref to the invoice. A verifier checks the chain, and the `payment.settled` claim shows an observation.

**5. Contribute.** Either party attaches evidence to a specific claim with `EvidenceRecorded`, and may record performance with `PerformanceRecorded`: the merchant a delivery note (`performance.completed`), the buyer a receipt copy. Responses to a dispute are events too. Everything is signed, attributable and anchored.

**6. Dispute variant.** The merchant invoices 120. The buyer pays the agreed 100 and opens a dispute on the amount. The claim shows as disputed, not adverse. The mock resolver rules with a `setAmount` effect, and the invoice reduces to settled at 100 with the full history visible.

**7. Onboard.** The buyer publishes a key-agreement statement with a higher `seq` that names an inbox at Host B. The mock KYC provider issues the buyer a `PersonIdentity` credential bound to the buyer's DID. The buyer moves to Host B. Host B imports the buyer's export bundle, validates the KYC provider's credential as issued, and re-verifies everything. It does not reissue the credential. Any KYC Host B owes it performs itself. The buyer's key is imported, or the browser key is linked to the new account. Host B was never involved in the original events.

**8. Authorise and verify.** The buyer records an `AuthorisationGranted` for the mock bureau with scope, purpose and duration. The bureau requests a presentation under it. The verifier produces a verification report with claim status for each claim, showing that fiscal registration, acceptance, performance and settlement are separate.

## What each party can observe

The demo records, and prints at the end, what each party actually saw.

| Party | Expected to see | Expected not to see |
|---|---|---|
| Host A storage and inbox | Sealed events by id, bucketed sizes, arrival times, network origins | Types, parties, links, streams, sequence numbers, inner timestamps |
| Host B after onboarding | A hosting export: sealed events and payload parts | The same, and the buyer's wraps and credentials |
| The mock bureau | Only the decrypted events in the presentation, and chosen disclosures | Unpresented events and undisclosed fields |

## What it must demonstrate

- Every action is independently attributable to its signer.
- Claims stay separate: the mock fiscal registration does not stand in for performance or payment.
- A buyer can leave one host for another with the history and credentials intact, and the receiving host validates the original issuer.
- Disclosure needs authorisation, and a bureau sees claim status, not a score.
- A history can be created, signed, exported and verified with no host (the host-free round trip).
- Storage providers and inbox operators hold only ciphertext, and the demo shows exactly what they saw.

## Needed from Phase B

See `PHASE-B-SCOPE.md`. In particular a browser-side signer with key export, a minimal second host implementation, presentation requests, authorisation handling, and test vectors for every step.

## Out of scope

Integration with the real tax authority, a real KYC provider, a real bureau, real funds or real personal data.
