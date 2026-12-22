# Phase A closure

Status: **closed.** Phase A was reopened once for the privacy review (`PRIVACY-REVIEW.md`) and finalised by the owner's finalisation brief (key scope, remaining limitations, post-quantum approach, review gates). Nothing in the specification is left open. Items that depend on outside facts, and concerns recorded separately in `OPEN-CONCERNS.md`, do not block implementation. No library code has been written.

## Checklist

Priority 0 items block the schemas. Priority 1 items are needed for coherent semantics. Priority 2 items are consistency and housekeeping.

| # | Priority | Item | Documents changed | Status |
|---|---|---|---|---|
| 1 | P0 | Adopt `13-claims-and-evidence.md` as the authoritative evidence model. Remove E0 to E3 | `00`, `01`, `02`, `03`, `07`, `09`, `10`, `11`, `12`, `13`, `DECISIONS`, `examples/live-demo` | Closed |
| 2 | P0 | Reconcile the event taxonomy: `EvidenceRecorded`, `ObservationRecorded`, `AuthorisationGranted`, `AuthorisationRevoked` against existing names and the earlier consent decision | `01`, `02`, `05`, `06`, `13`, `DECISIONS` (D27) | Closed |
| 3 | P0 | Normative payloads and refs for every event type | `02`, `01` | Closed |
| 4 | P0 | Normative reducer behaviour: event order, policy, obligation state, claim status, observations, disputes, authorisations, agreements, verification report | `14` (new), `03` | Closed |
| 5 | P0 | Identity credential semantics: issuer trust, expiry, revocation, entity and tax-ID binding, representatives, key rotation, non-exclusive credentials | `04` (rewritten), `02`, `14`, `07` | Closed |
| 6 | P0 | Export bundle and verifier presentation as distinct artefacts, including payloads, keys, evidence, proofs, credentials, authorisations | `09` (rewritten), `10` (rewritten), `02`, `06` | Closed |
| 7 | P0 | Host independence, and immutable commitments separate from mutable locators | `15` (new), `00`, `01`, `03`, `08`, `09` | Closed |
| 8 | P1 | Role-neutral claims and obligation events. `settles` generalised. `ObligationAccepted` and `ObligationRejected` replace the invoice-specific pair | `01`, `13`, `14`, `02` | Closed |
| 9 | P1 | Agreement lifecycle: recorded, accepted, terminated, amended by supersession | `01`, `02`, `14` | Closed |
| 10 | P1 | Closed vocabulary of dispute effects | `05`, `14`, `02` | Closed |
| 11 | P1 | Authority, authorisation and consent separated. Custody as delegation. Role overlaps disclosed | `04`, `06`, `01`, `13`, `00` | Closed |
| 12 | P1 | `IdentityLinked` reconciled with one signer per envelope | `01`, `02`, `04` | Closed |
| 13 | P1 | Time semantics: anchor time, pending events, key rotation grace | `03`, `14`, `04` | Closed |
| 14 | P2 | Decision log resolved | `DECISIONS` | Closed |
| 15 | P2 | Terminology and normative language | `00` | Closed |
| 16 | P2 | Cross-reference and consistency checks (below) | all | Closed |
| 17 | P2 | Live demo plan updated to the closed model | `examples/live-demo` | Closed |
| 18 | P2 | README rows and tagline | `README.md` | Owner edit, not blocking |

## Checks run

- No `E0` to `E3` grade remains outside the migration table in `13-claims-and-evidence.md` and the decision log.
- Retired names (`EvidenceSubmitted`, `InvoiceAccepted`, `InvoiceRejected`, `chain-tx`, `offchain`, `evm-tx`, `rail-receipt`, `statement-line`, `tax-receipt`, `buyer.accepted`, `supply.invoiced`, `goods.delivered`) appear only in notes saying what replaced them.
- Every spec file reference resolves to an existing file.
- Every event name used in the spec is in the taxonomy in `01-events.md`, apart from profile examples (`PayStatementIssued`).
- Every claim name used is in the core vocabulary, apart from profile examples (`employment.active`, `pay.accrued`).
- Every JSON example parses.

## External dependencies

- An independent cryptographic review of `16-sealing-and-delivery.md`. It gates production use.
These need facts from outside the repository. None blocks implementation, because each sits behind a profile or a verifier policy.

- MRA developer documentation: the validation response format, what a lookup returns, and access terms (`12-receipts.md`).
- Whether Malawian operators and banks offer signed records or authenticated data access (`11-settlement-methods.md`).
- Local law: KYC reliance, data protection, credit reporting, consumer credit and payment services.

## Sign-off

Phase A is closed when the owner confirms. Implementation scope is in `PHASE-B-SCOPE.md`. Coding starts only after that confirmation.

## Post-closure clarifications

Writing the schemas exposed small gaps. They were fixed in the spec in the same change (D43), and none reopens a Phase A decision.

- Proof encodings were undefined for the EIP-712 suite. Now `{ alg: "EIP712", kid, sig }`.
- The syntax of namespaced extension event types was undefined. Now `<reverse-DNS>/<PascalCaseName>`.
- Which refs each event type may carry, and how many, is now stated in `02-schemas.md`.
- Several field types were open and are now fixed (`02-schemas.md`, "Field types fixed by the schemas").
- A presentation example used a key id that was not a DID URL. Corrected.

## Privacy review (reopened and closed again)

The review found that envelope metadata was readable by anyone holding an envelope. The owner accepted the recommended design and added points to settle. All are specified.

| # | Priority | Item | Documents changed | Status |
|---|---|---|---|---|
| 19 | P0 | Sealed events with a per-event key. Hosts hold ciphertext | `00`, `01`, `03`, `06`, `10`, `15`, `16` (new) | Closed |
| 20 | P0 | Key-agreement statements: verification, expiry, revocation, rotation | `16`, `04` | Closed |
| 21 | P0 | HPKE context binding and the key-wrap format | `16` | Closed |
| 22 | P0 | Commitment-count hiding: padded, sorted, indistinguishable digests | `16`, `02` | Closed |
| 23 | P0 | What independent verification can and cannot establish | `03` | Closed |
| 24 | P0 | Stable event-id linkability documented | `06`, `16` | Closed |
| 25 | P1 | Multi-device keys, re-wrapping, recovery | `16`, `09` | Closed |
| 26 | P1 | Inbox delivery integrity, replay protection, retry, receipts | `16` | Closed |
| 27 | P1 | Historical key revocation limits documented | `04`, `06`, `16` | Closed |
| 28 | P1 | Loss of public fork detection documented | `06`, `14`, `16` | Closed |
| 29 | P1 | Bundles: hosting export, full export, encryption | `09`, `10` | Closed |
| 30 | P1 | Discovery without public indexes, host read access, dispute access | `15`, `06`, `08`, `05` | Closed |
| 31 | P2 | Gate 1: independent cryptographic review | `PHASE-B-SCOPE.md` | Before production |
| 32 | P2 | Gate 2: adversarial test vectors. Schema tests are not evidence of cryptographic correctness | `PHASE-B-SCOPE.md` | Before production |
| 33 | P2 | Gate 3: opacity demonstration | `15`, `examples/live-demo.md`, `PHASE-B-SCOPE.md` | Before production |

Consistency checks for this change: no spec text says an envelope is readable by a host, every cross-reference resolves, every JSON example in the new files validates, and the examples elsewhere were updated to the padded digest lists.

## Finalisation

The owner's finalisation brief asked for the minimum changes needed to close Phase A. All four are applied, with no cryptographic redesign, no new protocol feature, and no resolved decision reopened.

| # | Item | Where | Status |
|---|---|---|---|
| 34 | Key compromise: relationship-scoped keys recommended for institutions, identity-wide keys permitted with a larger blast radius, what compromise exposes, what rotation protects | `16`, `06`, D58 | Closed |
| 35 | Remaining limitations kept explicit, not redesigned: first-contact trust, no forward secrecy at rest, host-enforced access control is trust | `16`, `06`, D56 | Closed |
| 36 | Post-quantum migration approach documented, with suite-based agility preserved and nothing implemented | `16`, D59 | Closed |
| 37 | The three review gates preserved, and schema tests stated not to be evidence of cryptographic correctness | `PHASE-B-SCOPE.md`, `schemas/README.md`, D57 | Closed |

Further concerns found while doing this are in `OPEN-CONCERNS.md`. They are recorded, not decided.

**Phase A is closed.** The specification is complete for v0.1. Products such as a POS or a consumer app are built separately, on the protocol and its libraries. They are not part of the specification, and they are not the live demo. The gates in `PHASE-B-SCOPE.md` govern production use, not building.
