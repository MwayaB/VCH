# 04. Identity, credentials and authority

## Identifiers

`did:pkh` (wallet accounts), `did:web` (businesses and institutions), `did:key` (ephemeral and pairwise). Individuals SHOULD use a distinct **pairwise DID per relationship** so no single public address becomes a lifelong identity. A `did:web` identifier embeds a domain, so its document location is mutable and controlled by whoever runs the domain. Individuals SHOULD prefer DIDs that do not depend on a host. Verifiers keep DID document snapshots and key history (`09-export-bundle.md`).

## What each proof establishes

| Proof | Establishes | Does not establish |
|---|---|---|
| `WalletOwnershipProven` (CAIP-122 sign-in challenge; ERC-1271 for contract wallets) | Control of a key at time T, bound to verifier nonce, audience and expiry | Legal ownership, personhood, uniqueness |
| Identity credential (SD-JWT VC, holder-bound) | An issuer vouches that this DID belongs to a person or entity, at an assurance level | That the issuer is trustworthy, or that the key is not compromised now |
| `IdentityLinked` (one DID signs, the other counter-proves) | One controller behind two DIDs, or succession | Real-world identity |
| `AuthorityDelegated` | An entity let a key sign within stated scope and limits | That the delegator had legal authority |
| Representation credential | An attester vouches that a DID is a legal representative of an entity | That the entity's own delegation exists |

Wallet control alone never proves legal ownership or identity.

## Identity credentials

A credential associates a verified legal identity with a DID. It is signed by its issuer and bound to the holder. Three types are defined: `PersonIdentity`, `LegalEntity` and `Representation`. Decoded payload of a `LegalEntity` credential:

```json
{
  "iss": "did:web:kyc.example",
  "sub": "did:web:shop.example",
  "vct": "vch:credential:LegalEntity",
  "iat": 1796112000,
  "nbf": 1796112000,
  "exp": 1827648000,
  "status": { "status_list": { "idx": 412, "uri": "https://kyc.example/status/7" } },
  "assurance": "A2",
  "legalName": "Shop Ltd",
  "entityType": "company",
  "jurisdiction": "MW",
  "registry": { "scheme": "...", "idCommit": "sha256:..." },
  "taxId": { "scheme": "mra-tin", "commit": "sha256:..." }
}
```

Sensitive claims are selectively disclosable (SD-JWT VC).

**Rules**
- **C1. Any issuer.** A host, an independent KYC provider or a registry may issue. The issuer is identified by a DID, and issues under its own licence and procedures. The spec does not define how identity is verified.
- **C2. Bound to a DID, not to an account.** The subject is a DID. At presentation, the holder proves control with a key-binding signature over the verifier's nonce and audience, by a key that the DID authorises. The credential has no dependence on any host's account system.
- **C3. Attributes only.** A credential carries attributes the issuer chose to include. Raw identity documents and images never travel in a credential, an event, a bundle or a presentation.
- **C4. Non-exclusive.** A DID may hold any number of credentials from any number of issuers. None supersedes another, and absence of a credential means nothing.
- **C5. Receiving hosts validate, they do not reissue.** A host that receives a credential validates the original issuer's credential: signature, holder binding, validity period, status, and the issuer's standing under its own policy. It MUST NOT reissue it as its own or mark it superseded. It MAY issue its own additional credential about its own checks, naming itself as issuer. A verifier then sees both.
- **C6. Issuance timeline.** The issuer SHOULD record `IdentityAttested` in its stream (digest and status pointer, no personal data) so issuance time is provable. A credential is valid without the event, but historic validity checks then rely on the issuer's own `iat`, and a policy may refuse that.

## Issuer trust

There is no registry. A verifier's policy lists the issuers it accepts per credential type, with the maximum assurance it will credit, the jurisdictions in scope and any date limits. Community or regulator-published lists MAY exist and are inputs, never authorities. A report states which issuer and which policy entry a credit rested on, and flags when issuer, host or observer are the same organisation (`14-reducers.md`).

## Expiry and revocation

- A credential MUST carry an expiry and a status-list entry (W3C Bitstring Status List). The spec sets no maximum validity. A policy may.
- Revocation is announced by an `AttestationRevoked` event in the issuer's stream, with `effectiveFrom` and a `reason`. The status list gives the current answer, and the event gives the timeline.
- `administrative`, `superseded` and `holder-request` revocations are forward-only: they take effect from the revocation event's time. `compromised` and `issued-in-error` revocations MAY be retroactive to the stated `effectiveFrom`, never earlier than the credential's `nbf`.
- **Evaluation.** `bindingValid(did, type, t)` holds when: the signature verifies; the issuer is accepted by policy; `nbf <= t < exp`; and no effective revocation has `effectiveFrom <= t`. Present-tense checks use `now` and also require a fresh holder-binding proof. Historic checks, such as "was this signer bound when the event was signed", use `t(e)`. If only a status list says revoked and there is no revocation event, the credential is treated as revoked from the status list's snapshot time, and historic validity is reported `statusUnknown`.

## Legal entity and tax ID binding

A `LegalEntity` credential binds an entity DID to its registry identifier and tax ID. To check a receipt, the holder discloses the tax ID and salt, the verifier recomputes the commitment, and compares it with the receipt's tax ID and with `taxId.commit`. A `PersonIdentity` credential may carry a `taxId` too, and is more sensitive. Binding types used in policy: `legal-entity`, `person`, `tax-id`.

## Authority and representatives

Two different things are called authority, and they are checked separately.

- **Signing authority** is technical: an entity's stream may be signed by someone else's key. It is granted by `AuthorityDelegated` in the entity's stream, anchored, and checked at the event's time.
- **Legal authority** is whether a person may bind the entity. It is vouched for by a `Representation` credential from an attester or registry. A policy may require it for high-value events.

`AuthorityDelegated` carries `delegate`, `role` (`signer`, `representative`, `recovery`, `custodian`), `scope` (event types, a maximum amount, optionally counterparties), a validity period, and `maxDepth` (0 forbids further delegation). `authorityValid(signer, stream, event, t)` holds when the signer is the stream owner's key valid at `t`, or a chain of delegations leads from the owner to the signer, each valid at `t`, each scope covering the event's type and amount, and the chain no deeper than any link allows. A delegation is revoked by `AttestationRevoked` or superseded by a new `AuthorityDelegated`.

Employers and other entities change staff. A departing representative's delegation is revoked, and any key they shared is rotated. Delegations over an individual's stream carry the most risk of abuse, so a policy may require a `Representation` credential for them.

**Custody is delegation.** A host or other party that holds a user's key and signs for them does so as a `custodian` under an explicit `AuthorityDelegated`. Reports mark such events `signedUnderDelegation: custodian`, so a verifier can see who actually signed and discount it. The holder can revoke the delegation and move to a key they control.

## Key rotation

`KeyRotated` is signed by the old key, or by a recovery set declared in advance (`AuthorityDelegated` with role `recovery`, m-of-n approvals) with a published time lock and a cancellation right for the old key. A fallback is an issuer's continuity credential, accepted only by verifiers that trust that issuer. Events signed by the old key before the rotation took effect stay valid. Late-anchored events are covered by the rotation's `grace` (`03-signing-anchoring.md`).

**Credentials across rotation.** Credentials are bound to a DID. For DID methods whose key set can change (`did:web`), rotation does not touch the credential. For `did:pkh` and `did:key`, rotation means a new DID, shown by `IdentityLinked` with `relation: succession`, signed by the new DID with a counter-proof from the old one (or approved by the recovery set). The credential on the old DID is then handled one of two ways:
- the issuer reissues it to the new DID after checking the succession, which is the issuer's decision; or
- a verifier's policy accepts the old credential together with the succession link, provided the old DID has no `compromised` revocation and the succession was anchored before any compromise was reported.

Historic events stay attributed to the old DID. A succession also needs a new key-agreement statement from the new DID. The old DID's last statement SHOULD put all its keys in `revoked`.

## Key-agreement keys

Key-agreement keys are separate from signing keys. They let others wrap event keys to a DID (`16-sealing-and-delivery.md`).

- `did:key`: the X25519 key is derived from the Ed25519 key. No statement is needed.
- `did:web`: the DID document's `keyAgreement` entry.
- Any DID, and always `did:pkh`: a signed key-agreement statement, verified as `16-sealing-and-delivery.md` sets out, with `seq`, expiry, revocation and a handshake `challenge`.
- Rotating a signing key (`KeyRotated`) does not rotate key-agreement keys, and the other way round. A statement signed by a key that was rotated out before the statement's `validFrom` is invalid.
- Historical limits: revoking or rotating a key stops future use and does not protect what was already wrapped to it. After a compromise, assume exposure of everything wrapped to that key.

## Ownership of history

"This history is mine" means: I can sign a fresh verifier challenge as the subject DIDs named in the events and, for higher assurance, those DIDs are bound to an identity credential presented in the same session. Verifiers SHOULD require a recent holder-bound presentation so history cannot be sold or rented together with its keys.

## Assurance levels

A0 wallet control only. A1 phone or account-control attestation. A2 government-ID verification by an issuer. A3 in-person or notarised. Businesses add a registry attestation. The levels are labels an issuer attaches, not a ranking the protocol imposes. Verifiers declare the level they require.

## Portability and the receiving host

Credentials travel with a holder's history in export bundles, as the credential plus verification material (issuer DID document snapshots, status-list snapshots), never as raw identity documents (`09-export-bundle.md`).

Portability of a credential is not portability of KYC obligations. A receiving host that onboards the holder has its own legal duties. Importing a credential gives it evidence it may weigh. Whether it may rely on that credential to meet its own KYC duties is a question for its regulator, and the spec does not answer it. Importing does not create KYC status for the host, and does not transfer liability to or from the issuer.
