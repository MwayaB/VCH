# Decision log

Status: **accepted** (settled for v0.1), **superseded** (replaced by a later decision). Nothing in Phase A is left open. Items that depend on facts outside the repo are listed at the end as external dependencies, and none of them blocks implementation.

| # | Decision | Status | Choice |
|---|---|---|---|
| D1 | Streams per signer or per subject | accepted | Per signer. Indexers build subject views |
| D2 | Counterparty acknowledgement | accepted | A separate event in the counterparty's stream. One signer per envelope |
| D3 | Payment binding | accepted | Payer-signed `PaymentRecorded` with a `settles` ref to an obligation event. Payee confirmation optional. A reference contract is a profile |
| D4 | Hash and Merkle function | accepted | SHA-256 everywhere |
| D5 | Anchor chain | accepted | Chain-agnostic by CAIP-2 id. Gnosis Chiado for the demo |
| D6 | Credential format | accepted | SD-JWT VC and JWS. BBS and zero-knowledge deferred |
| D7 | Checkpoint activity leakage | accepted | Salted checkpoint commitments, disclosed on demand |
| D8 | Who pays anchor gas | accepted | Anyone. Hosts and processors are expected to batch |
| D9 | Dispute bonds | accepted | Optional profile, not core |
| D10 | Invoice as the commercial origination primitive | accepted | One lightweight invoice. Minimal form needs only issuer, amount, currency |
| D11 | Phase B stack | accepted | TypeScript, Ajv, noble-curves, jose, Vitest, a small Solidity anchor. Scope in `PHASE-B-SCOPE.md` |
| D12 | Retroactive invoices | accepted | Allowed with no time limit. Derived `retroactive` flag. An obligee-only payment link is a single party's assertion |
| D13 | Supporting evidence | accepted | Never required. Recorded per claim (D25) |
| D14 | Non-commercial transfers | accepted | No separate event family. Unreferenced `PaymentRecorded` with an optional purpose tag |
| D15 | Document provenance | accepted | `documents` payload field with `cid` and salted `commit`. Nothing document-specific in the contract |
| D16 | Storage and retrieval of envelopes | accepted | Outside the core. Hosts are optional (D35) |
| D17 | Delivery to subjects | accepted | The signer MUST deliver envelope and wrapped key to every subject, to storage the subject can export from |
| D18 | Export bundle | accepted | Self-verifying bundle (`09-export-bundle.md`). See D36 |
| D19 | Full disclosure | accepted | Optional profile, opt-in per verifier, never the default |
| D20 | Settlement methods | accepted | `settlement` is `{ method, ref }`. Evidence and checks are recorded as claims and observations. Profiles define procedures. Token currencies are CAIP-19 asset ids |
| D21 | Chain-agnostic core | accepted | Chains appear only as CAIP-2 ids. Anchor references are `{ chain, ref }`. EVM is the reference profile |
| D22 | Artifact taxonomy | accepted | Only envelopes are events. Credentials, requests, responses, presentations, bundles and reports are not (`10-artifacts.md`) |
| D23 | Gas and relaying | accepted | Hosts submit anchors and may relay payer-signed authorisations. Verifiers read the token transfer's `from` and `to`. An EVM-profile pattern, not core |
| D24 | Receipts as event-level grade | superseded | Replaced by D25. Receipts are evidence and observations for `fiscal.registered` |
| D25 | Evidence model | accepted | Claim-specific evidence provenance (`13-claims-and-evidence.md`) replaces E0 to E3 everywhere. Assertions, evidence, observations, bindings and authorisations are separate concerns |
| D26 | Claims and obligations | accepted | Role-neutral core claims over obligation events. `ObligationAccepted` and `ObligationRejected` replace the invoice-specific pair. `PerformanceRecorded` added. Payer-side `settles` is an implicit acceptance |
| D27 | New evidence and authorisation events | accepted | `EvidenceRecorded` replaces `EvidenceSubmitted`. `ObservationRecorded`, `AuthorisationGranted` and `AuthorisationRevoked` added. The authorisation events replace the earlier removal of ConsentGranted and ConsentRevoked: they are a standing permission for a verifier, separate from key wrapping and per-request consent (`06-privacy.md`) |
| D28 | Observations | accepted | Events in the observer's stream, or local entries in a verifier's report. The observer is not the asserter. Trust is by verifier policy. No default observers |
| D29 | Reducers | accepted | Deterministic and policy-parameterised, with one total event order, named reference policies and a verification report (`14-reducers.md`) |
| D30 | Agreement lifecycle | accepted | Recorded, accepted, terminated. An amendment is a superseding record that takes effect when the other party accepts |
| D31 | Dispute effects | accepted | Closed vocabulary: `setAmount`, `annul`, `uphold`, `unlink` (`05-disputes.md`) |
| D32 | Identity credentials | accepted | Issued by any host, KYC provider or registry. Bound to a DID. Attributes only, never raw documents. Non-exclusive. A receiving host validates the original issuer and does not reissue or supersede it |
| D33 | Credential validity | accepted | Expiry and a status-list entry are required. Revocation carries `effectiveFrom` and a reason. Forward-only for administrative reasons, retroactive allowed for compromise and error. Historic checks use event time, present checks use now |
| D34 | Authority, authorisation and custody | accepted | Signing authority (`AuthorityDelegated`) is separate from legal authority (representation credential) and from disclosure authorisation. Custody is an explicit delegation. Role overlaps are disclosed in reports |
| D35 | Host independence | accepted | Everything can be done without a host. Hosts are optional services. Immutable commitments are separate from mutable locators (`15-hosts-and-locators.md`) |
| D36 | Bundle and presentation | accepted | Different artefacts. A bundle is the owner's complete container with credentials and verification snapshots. A presentation is a request-bound slice for one verifier. Bundle encoding is a directory, transported as ZIP |
| D37 | Wrapped keys across rotation | accepted | Wrapped to the key-agreement key at export. After rotation the owner re-wraps, and a signer SHOULD re-wrap on request |
| D38 | Profile messages | accepted | Requests and responses are not anchored. The enumeration credential carries a digest of the DID set, not the set |
| D39 | Pairwise DIDs | accepted | SHOULD for individuals. Unlinkability cannot be added to events already created |
| D40 | Events that name other parties | accepted | No protocol-level counterparty consent. Onward disclosure is the holder's act under the law, and a party restricts it by what it puts in the event |
| D41 | `IdentityLinked` | accepted | One envelope signer, with the other DID's signature as a counter-proof in the payload |
| D42 | Domain expansion | accepted | Payroll and similar domains are profiles over role-neutral core claims. They are not in the initial implementation |
| D43 | Schemas | accepted | `schemas/` is the machine-readable form of `02-schemas.md`. Proof encodings, extension type names (`<reverse-DNS>/<PascalCase>`), allowed refs per type and several field types were pinned down while writing them |

## Deferred to profiles or later phases

- How payers without a wallet produce a signed `PaymentRecorded`: a profile or implementation matter.
- A conversion record for settlement at a rate other than par.
- Profiles for non-EVM chains: anchor locator, settlement locator, finality and wallet signatures.
- How a verifier discovers and trusts a rail operator's signing key (`did:web` is the likely default).
- Zero-knowledge and BBS proofs.
- Assignment of obligations to a financier (for BNPL and factoring).
- A content-addressed archive format for bundles.
- Employment and other domain profiles.

## External dependencies (do not block Phase A or Phase B)

- MRA developer documentation: whether the online validation response is an asymmetric signature or only a URL, what the validation page returns without authentication, and access terms (`12-receipts.md`).
- Whether Malawian operators and banks offer signed records or authenticated data access (`11-settlement-methods.md`).
- Local legal and regulatory questions: KYC reliance, data protection, credit reporting, consumer credit and payment services.

## Changes since the first draft

- Settlement is one `{ method, ref }` shape for chains and rails. Chains appear only as CAIP-2 ids.
- Roles are by function. The participants table and the roles list follow them.
- Payment binding is payer-side, and obligations are role-neutral.
- Evidence is recorded per claim. Event-level E0 to E3 grades are removed.
- Reducers, claim status and the verification report are normative (`14-reducers.md`).
- Identity credential semantics, host independence and the bundle and presentation split are specified (`04`, `15`, `09`, `10`).
- JSON Schemas implemented in `schemas/` with fixtures and tests (D43).
- `examples/live-demo.md` is the Phase C plan. `PHASE-A-CLOSURE.md` records closure and `PHASE-B-SCOPE.md` defines implementation scope.
