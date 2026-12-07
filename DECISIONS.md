# Decision log

Status: **accepted** (settled), **proposed** (my recommendation, awaiting confirmation), **open**.

| # | Decision | Status | Choice |
|---|---|---|---|
| D1 | Streams per signer or per subject | proposed | Per signer; indexers build subject views |
| D2 | Counterparty acknowledgement | proposed | Separate event in the counterparty's stream |
| D3 | Payment binding | proposed | Payer and payee both sign `PaymentRecorded` in core; reference contract is a profile |
| D4 | Hash and Merkle function | proposed | SHA-256 everywhere |
| D5 | Anchor chain | proposed | One low-fee EVM chain for the demo; multi-chain by design |
| D6 | Credential format | proposed | SD-JWT VC and JWS; defer BBS and zero-knowledge |
| D7 | Checkpoint activity leakage | proposed | Salted checkpoint commitments, disclosed on demand |
| D8 | Who pays anchor gas | proposed | Anyone; expect processors and indexers to batch |
| D9 | Dispute bonds | proposed | Optional profile |
| D10 | Invoice as the commercial origination primitive | **accepted** | One lightweight invoice; minimal form needs only issuer, amount, currency |
| D11 | Phase B stack | proposed | TypeScript, Ajv, noble-curves, jose, Vitest, small Solidity anchor on local EVM and a testnet |
| D12 | Retroactive invoices | **accepted** | Allowed with no time limit; derived `retroactive` flag; issuer-only link to an existing payment is E0 |
| D13 | Supporting evidence | **accepted** | Never required; grades derive from what exists |
| D14 | Non-commercial transfers | proposed | No separate event family. Unreferenced `PaymentRecorded` with an optional purpose tag |
| D15 | Document provenance | proposed | `documents` payload field with `cid` and salted `commit`; nothing document-specific in the contract |
| D16 | Storage and retrieval of envelopes | proposed | Left to implementations and profiles; no retrieval API in core |
| D17 | Delivery to subjects | proposed | Signer MUST deliver envelope and wrapped key to every subject, to storage the subject can export from |
| D18 | Export bundle | proposed | Standard self-verifying bundle format (`spec/09-export-bundle.md`) |
| D19 | Full disclosure | **accepted** | Optional profile (`spec/06-privacy.md`): holder proves a full DID set, optionally with an identity-provider completeness attestation. Opt-in per verifier, never the default |

## Changes since the first draft

- `TransferRecorded` removed (D14). Receipt profile removed (D10, D12).
- `ConsentGranted` and `ConsentRevoked` removed. Access is controlled by key wrapping and short-lived presentations.
- `settledBy` ref added so an invoice can link to an earlier payment.
- `documents` field and explicit document provenance chain added (D15).
- Consumer-rights, regulatory-compliance and detailed governance text trimmed to implementation-relevant behaviour. Deployers handle compliance through profiles.
- Delivery-to-subjects rule added to `spec/01-events.md` (D17).
- `spec/09-export-bundle.md` added so history is portable between hosts (D18).
- Full-disclosure profile added to `spec/06-privacy.md` (D19).

## Open questions

- Exact JSON Schema for each event type (Phase B).
- Whether `StreamCheckpoint` should be mandatory for merchants above some volume (probably a profile).
- Receipt format for rail operators that sign settlement receipts (needs a concrete rail to design against).
- Bundle encoding: plain directory or zip, versus a content-addressed archive such as CAR.
- How a bundle handles events whose wrapped keys target a subject key that has since rotated.
- Whether profile requests and responses should be anchored or logged anywhere, so a holder can later show what was asked of them. Currently they are not.
- Whether `enumeration.credential` should list the DIDs itself or only a digest of the set, so the provider doesn't re-disclose them to the verifier.
