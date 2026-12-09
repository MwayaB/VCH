# Decision log

Status: **accepted** (settled), **proposed** (my recommendation, awaiting confirmation), **open**.

| # | Decision | Status | Choice |
|---|---|---|---|
| D1 | Streams per signer or per subject | proposed | Per signer; indexers build subject views |
| D2 | Counterparty acknowledgement | proposed | Separate event in the counterparty's stream |
| D3 | Payment binding | **accepted** | Payer-signed `PaymentRecorded` with a `settles` ref to the invoice. Payee confirmation optional. Reference contract is a profile |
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
| D20 | Settlement methods | **accepted** | One shape for every payment method: `settlement` is `{ method, ref, evidence }`, where `method` is a CAIP-2 chain id or a namespaced rail id. The core does not distinguish chains from rails: the method's profile defines `ref` and the check, and grades follow what the verifier can check. Token currencies are CAIP-19 asset ids. Reference profiles for on-chain, mobile money, bank and cash settlement are in `spec/11-settlement-methods.md` |
| D21 | Chain-agnostic core | **accepted** | Chains appear only as CAIP-2 ids in anchors and settlements. Anchor references are `{ chain, ref }`. EVM is the reference profile |
| D22 | Artifact taxonomy | proposed | Only envelopes are events. Requests, responses, presentations and export bundles are non-event exchange artifacts. Bundles never go to verifiers; presentations carry only the requested scope (`spec/10-artifacts.md`) |
| D23 | Gas and relaying | proposed | Hosts submit anchors. Hosts may relay payer-signed payment authorizations. Verifiers read the token transfer's `from` and `to`, not the transaction sender. Relaying is an EVM-profile pattern, not core |

## Changes since the first draft

- `TransferRecorded` removed (D14). Receipt profile removed (D10, D12).
- `ConsentGranted` and `ConsentRevoked` removed. Access is controlled by key wrapping and short-lived presentations.
- `settledBy` ref added so an invoice can link to an earlier payment.
- `documents` field and explicit document provenance chain added (D15).
- Consumer-rights, regulatory-compliance and detailed governance text trimmed to implementation-relevant behaviour. Deployers handle compliance through profiles.
- Delivery-to-subjects rule added to `spec/01-events.md` (D17).
- `spec/09-export-bundle.md` added so history is portable between hosts (D18).
- Full-disclosure profile added to `spec/06-privacy.md` (D19), with request and response shapes in `spec/02-schemas.md`.
- Payment binding settled as payer-side (D3). Settlement is a typed object and the core defines only `evm-tx` (D20). Native-asset transfers allowed (`logIndex` optional).
- Roles section added to `spec/00-overview.md`.
- `examples/live-demo.md` added as the Phase C plan.
- Chain-agnostic core (D21): anchors and settlements refer to chains by CAIP-2 id, with EVM as the reference profile.
- Off-chain payment referencing moved into the core as the `offchain` settlement type (D20), with account references for parties without a DID. This reverses an earlier trim that left only `evm-tx` in core.
- Settlement unified (D20): one `{ method, ref, evidence }` shape for chains and rails, replacing the `chain-tx` and `offchain` types. `settlementPreference` entries use the same `method` field and are accepted at par with the invoice currency. Roles are defined by function (issuer, payer, verifier, attester, resolver, host), and the incentives table follows them.
- `spec/11-settlement-methods.md` added: what a method profile must define, plus reference profiles for on-chain, mobile money, bank transfer and cash. The mobile money and bank profiles are drafts until checked against real statements.
- `spec/10-artifacts.md` added to separate envelopes, payloads, export bundles, requests, responses and presentations. Full-disclosure delivery now uses a presentation, not an export bundle, because bundle keys are wrapped to the owner.

## Open questions

- Exact JSON Schema for each event type (Phase B).
- Whether `StreamCheckpoint` should be mandatory for high-volume signers (probably a profile).
- Receipt format for rail operators that sign settlement receipts (needs a concrete rail to design against).
- Bundle encoding: plain directory or zip, versus a content-addressed archive such as CAR.
- How a bundle handles events whose wrapped keys target a subject key that has since rotated.
- Whether profile requests and responses should be anchored or logged, so a holder can later show what was asked of them. Currently they are not.
- Whether `enumeration.credential` should list the DIDs itself or only a digest of the set.
- Presentations reveal envelope `subjects`. Should the spec require or strongly default to pairwise DIDs for subjects, and say plainly that unlinkability cannot be added to events already created?
- How payers without a wallet produce a signed `PaymentRecorded` is outside the core. Profiles or implementations define it.
- v0.1 treats every method listed in `settlementPreference` as settling the invoice at par. A conversion record for settlement at any other rate is not yet defined.
- A closed vocabulary of machine-readable dispute `effects`, which reducers need.
- Chain profiles for non-EVM chains (anchor locator, settlement locator, finality, wallet signatures). None are written yet.
- How a verifier discovers and trusts a rail operator's signing key. `did:web` is the likely default.
- Formal schema for presentations, and whether a verifier can request more disclosures later without a full re-presentation.
- Whether operators and banks offer signed transaction records or authenticated data access, and in what form (see `spec/11-settlement-methods.md`).
- How an issuer proves control of a mobile money or bank account for the receiver check.
- Whether a tax authority's receipt validation page returns machine-readable data that a verifier or attester can fetch, and under what access terms.
- What share of target issuers are covered by a tax receipt scheme at all. Check against real merchants.
