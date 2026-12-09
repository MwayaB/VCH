# Live demo plan (Phase C)

Status: plan. Nothing here is implemented yet.

The public demo follows a complete commercial lifecycle: a merchant issues an invoice, the buyer receives a link and can accept, pay or dispute it, and both parties contribute evidence and responses. Every action is a signed, independently attributable event. The buyer then onboards onto an independent VCH host, which establishes a portable history that a licensed credit reference bureau could eventually consume with the buyer's authorisation.

## Ground rules

- **Synthetic only.** Testnet, demo token, invented people and businesses. No real money, no real personal data, and no real invoices.
- **A demonstration, not a service.** The demo operator holds no buyer keys and takes custody of nothing.
- **Mocks are labelled.** The resolver, the authority and the bureau are mocks. No real authority or licensed bureau takes part.
- **Two independent hosts.** Host A serves the merchant. Host B is a separate implementation that the buyer moves to.

## Setup

- Chain: the Gnosis Chiado testnet, with `contracts/Anchor.sol`.
- Token: a demo-only kwacha ERC-20, with value assumed to track MWK 1:1 by labelling only. Invoices are denominated in the token's CAIP-19 asset id.
- Gas: the buyer holds no gas token. The buyer signs an EIP-3009-style authorisation and Host A submits it.
- Parties: merchant (issuer), buyer (payer), resolver (mock), authority (mock, optional), bureau (mock verifier).

## Lifecycle

**1. Issue.** The merchant creates an invoice and issues it. Optionally the mock authority registers a fiscal receipt and the merchant records it as evidence for `fiscal.registered`. Event ids are batched and anchored.

**2. The link.** The buyer opens the invoice link. Viewing creates no event. The buyer's browser creates the buyer's key on the first action. Host A never holds it.

**3. Respond.** The buyer accepts (`obligation.accepted`), rejects, or disputes. Acknowledging receipt without accepting is not a separate claim and has no event.

**4. Pay.** The buyer pays in the demo token. The buyer signs `PaymentRecorded` with a `settles` ref to the invoice. A verifier checks the chain, and the `payment.settled` claim shows an observation.

**5. Contribute.** Either party attaches evidence to a specific claim with `EvidenceRecorded`: the merchant a delivery note (`performance.completed`), the buyer a receipt copy. Responses to a dispute are events too. Everything is signed, attributable and anchored.

**6. Dispute variant.** The merchant invoices 120. The buyer pays the agreed 100 and opens a dispute on the amount. The claim shows as disputed, not adverse. The mock resolver rules, and the invoice reduces to settled at 100 with the full history visible.

**7. Onboard.** The buyer moves to Host B. Host B imports the buyer's export bundle and re-verifies everything. The buyer's key is imported, or the browser key is linked to the new account. Host B was never involved in the original events.

**8. Authorise and verify.** The buyer grants the mock bureau an authorisation with scope, purpose and duration. The bureau requests a presentation. The verifier produces a verification report with claim status for each claim, showing that fiscal registration, acceptance, delivery and settlement are separate.

## What it must demonstrate

- Every action is independently attributable to its signer.
- Claims stay separate: the mock fiscal registration does not stand in for delivery or payment.
- A buyer can leave one host for another with the history intact.
- Disclosure needs authorisation, and a bureau sees claim status, not a score.

## Needed from Phase B

- The claim and evidence model in `spec/13-claims-and-evidence.md`.
- Selective disclosure of payload fields.
- A browser-side signer with key export.
- A second host implementation, even a minimal one.
- Presentation requests and authorisation handling.
- Test vectors for every step, so another implementation can be checked against them.

## Out of scope

Integration with the real tax authority, a real bureau, real funds or real personal data.
