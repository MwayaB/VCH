# Live demo plan (Phase C)

Status: plan. Nothing here is implemented yet.

## Setup

- **Parties:** one merchant, one customer, one lender (verifier), one dispute resolver.
- **Chain:** Gnosis Chain. Use the Chiado testnet first. The anchor contract (`contracts/Anchor.sol`) is deployed once.
- **Token:** a demo-only ERC-20 "kwacha" token. Its value is assumed to track MWK 1:1 by labelling only. It is not a real currency and has no backing.
- **Currency in events:** invoices are denominated in the token's CAIP-19 asset id (`eip155:100/erc20:<address>` on mainnet, or the Chiado equivalent), so payments settle in the invoice's own currency and no conversion record is needed.
- **Gas:** the customer holds no gas token. The customer signs an EIP-3009-style transfer authorization and the merchant's host submits it and pays the gas. The demo token implements the authorization function, and the authorization's nonce carries the invoice id. Anchoring is one batch root per run, paid by the host.
- **Resolver:** a mock resolver with a mock authority credential, clearly labelled.

## Flows

**A. Invoice first.** The merchant issues a signed invoice. The customer pays in the demo token. The customer signs `PaymentRecorded` with a `settles` ref to the invoice. The invoice reduces to Paid with an E2 settlement and an E1 acknowledgement. Event ids are batched and anchored on-chain.

**B. Payment first.** The customer pays with no invoice. The customer signs an unreferenced `PaymentRecorded`. The merchant then issues an invoice with a `settledBy` ref to that payment. The reducer marks the invoice `retroactive`. The link is E0 until the customer sends `InvoiceAccepted`, which lifts it to E1.

**C. History request.** The lender sends a signed request. The customer signs a challenge to prove control of their DID and answers with a presentation of selected events, with other fields redacted. The lender verifies signatures, inclusion proofs and anchor logs, and reports the named checks.

**D. Dispute and resolution.** The merchant issues an invoice for 120. The customer pays 100 as agreed and opens `DisputeOpened` (kind `amount`). The invoice shows as Disputed, not as an adverse event. The resolver issues `DisputeResolved` (outcome `RecordCorrected`) with an effect setting the amount to 100. The invoice reduces to Paid. The original invoice and the whole dispute stay visible.

## Requirements this puts on Phase B

- Selective disclosure of payload fields (salted digests and reveals).
- A presentation request and challenge-response, not only the full-disclosure profile.
- A minimal resolver authority credential and its verification.
- A closed vocabulary of machine-readable dispute `effects`, since the reducer applies them.
- Test vectors for every flow above, so another implementation can be checked against these.
