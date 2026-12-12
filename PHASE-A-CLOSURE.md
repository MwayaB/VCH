# Phase A closure

Status: **closed, pending owner sign-off.** All items below are done in the specification. Nothing in Phase A is left open inside the repository. Items that depend on outside facts are listed at the end and do not block implementation. No code has been written.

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
