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
| Issuer never records an unfavourable event | Counterparty-held corroborating events, checkpoints, sequence gaps | Single-party events can still be omitted; completeness is scoped |
| Silent edit or deletion | Hash chain, anchoring, supersession model | None after anchoring |
| Stream forking | Equivocation proofs, earlier anchor wins | Parties who never see both versions |
| Padded cash history | Cash reported apart, split by who signed, with anchor times; no score | Invented sales, and a second identity confirming them |
| Fraudulent invoices | Claim status shows who asserted and who corroborated; policies do not count unaccepted, unsettled invoices | Fabricated invoices between colluding counterparties |
| Relabelling own inflows as sales via retroactive invoices | An obligee-only link is a single party's assertion; payer acknowledgement, a payer-side `settles`, or an observed settlement is needed to count it | Colluding payer |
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
| Weak or captured KYC provider (host that is also attester) | Credentials are non-exclusive, verifier policy picks issuers, reports disclose role overlaps | Small markets with one provider |
| Credential reissued or hidden by a receiving host | Hosts validate and may not supersede the original issuer's credential (C5) | A host that refuses to export |
| Custodial key misuse | Custody is an explicit delegation with scope, revocable, shown in reports | Holders who never rotate away |
| Representative abuse (staff, agents, relatives) | Scoped, limited, revocable delegations, optional representation credentials, rotation on departure | Collusion inside the entity |
| Stale or retroactive revocation games | `effectiveFrom` and reason semantics, status snapshots with times, `statusUnknown` reported | Issuers that revoke slowly |
| Cherry-picked observations | Freshness requirements, re-observation at verification time | Holders who control which observations they show |
| Authorisation replay or use after revocation | Grants are scoped, expiring, cited in each request and checked by the releaser | A releaser that ignores revocation |
| Locator manipulation or censorship by a host | Content addressed by id, bytes checked against it, locators are hints, bundles are exportable | Availability, not integrity |
| Observer collusion with an asserter | Observer may not be an asserter, trust lists are the verifier's, reports name observers | Colluding trusted observers |
| Host or storage provider reads relationships from envelopes | Events are sealed. Hosts hold ciphertext in size buckets | Timing, volume and network origin |
| Inbox operator reconstructs who talks to whom | Delivery messages carry one recipient's wraps and a sealed event, with no DIDs or types in the clear | The operator sees recipient endpoints and arrival times |
| Stable event ids link sightings across contexts | Ids reveal no content. Present only what is needed, use pairwise DIDs, anchor in shared batches | Linkability by id is inherent (`06-privacy.md`) |
| Compromise of a key-agreement key | Rotation, per-relationship keys, deleting retired wraps | No forward secrecy at rest. Past captures stay readable |
| Replay, spoofing or downgrade of a key-agreement statement | `seq`, `validUntil`, `challenge`, signature check, audience binding | First contact is only as strong as the channel that delivered the DID |
| Delivery replay, reordering or flooding | Idempotent by id, id-bound wraps, retry rules, inbox policy | A network or operator can delay or drop |
| Telling decoy digests from real ones, or counting fields | Power-of-two count, decoys indistinguishable from real digests, sorted list | A presentation shows which disclosures the holder chose |
| Loss of public fork detection | Checkpoints, counterparties' copies, completeness credentials from readers | Forks between events nobody present can read go unseen |
| Misuse of a read grant (host, indexer, resolver) | Grants are explicit wraps, limited to chosen events, listed in reports | A reader keeps what it read |
| Total key loss | Recovery key, re-wrap by other recipients | Content lost if no copy of a wrap survives |
