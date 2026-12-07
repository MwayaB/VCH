# 07. Security assumptions and threat model

## Assumptions

1. The signature schemes and SHA-256 are secure.
2. The anchoring chain is final after the declared depth and not censoring everywhere.
3. Key holders protect their keys or use recovery.
4. At least one honest party per event holds a copy.
5. Verifiers choose their own trust lists.

## Threats

| Threat | Mitigation | Residual risk |
|---|---|---|
| Issuer never records an unfavourable event | Counterparty-held E1 events, checkpoints, sequence gaps | Single-party events can still be omitted; completeness is scoped |
| Silent edit or deletion | Hash chain, anchoring, supersession model | None after anchoring |
| Stream forking | Equivocation proofs, earlier anchor wins | Parties who never see both versions |
| Fraudulent invoices | E0 weighting, no credit for unacknowledged and unsettled invoices | Fabricated invoices between colluding counterparties |
| Relabelling own inflows as sales via retroactive invoices | Link-by-issuer-only is E0; payer acknowledgement or payer-side `settles` needed for E1 | Colluding payer |
| Circular trade and wash volume | Interpreters do graph analysis, counterparty diversity and funding-source checks | Not solvable in protocol; sophisticated rings may pass |
| Sybil identities | Assurance levels, identity-bound credentials, optional fee or bond profiles | Cheap A0 identities exist by design; weight them low |
| Impersonation and identity theft | Holder-bound credentials, fresh challenges, `RecordAnnulled` outcome | Weak provider onboarding |
| Key compromise | `KeyRotated` with time lock, key history at anchor time, short-lived presentations | Events signed before revocation is discovered stay valid |
| History renting or selling | Fresh holder-bound credential at presentation | Cooperating seller |
| False or malicious attestations | Signed methodology, verifier trust lists, `AttestationRevoked` | Reputation risk in small markets |
| Frivolous or retaliatory disputes | Standing, optional bonds, `Unanswered` not treated as a win | Delay harm to creditors |
| Fake resolver authority | Authority credentials chained to trusted issuers, scope and value caps | Wrong trust list |
| Address and counterparty correlation | Pairwise DIDs, encrypted payloads, salted digests | Public settlement graph |
| Coerced disclosure | Audience-bound short presentations | Out of scope |
| Anchor censorship or outage | Anyone can anchor, multi-chain anchors, offline signing | Delay in proof of time |
