# 04. Identity and ownership

## Identifiers

`did:pkh` (wallet accounts), `did:web` (businesses and institutions), `did:key` (ephemeral and pairwise). Individuals SHOULD use a distinct **pairwise DID per relationship** so no single public address becomes a lifelong identity.

## What each proof establishes

| Proof | Establishes | Does not establish |
|---|---|---|
| `WalletOwnershipProven` (CAIP-122 sign-in challenge; ERC-1271 for contract wallets) | Control of a key at time T, bound to verifier nonce, audience and expiry | Legal ownership, personhood, uniqueness |
| Identity credential (SD-JWT VC, holder-bound) | A provider vouches that this key belongs to a person or business at assurance level A1 to A3 | That the provider is trustworthy, or that the key is not compromised now |
| `IdentityLinked` (both DIDs sign) | One controller behind two DIDs | Real-world identity |
| `AuthorityDelegated` | An entity let a key sign within stated scope and limits | That the delegator had legal authority |

Wallet control alone never proves legal ownership or identity.

## Assurance levels

A0 wallet control only. A1 phone or account-control attestation. A2 government-ID verification by an identity provider. A3 in-person or notarised. Businesses add a registry attestation and an authorised-signatory credential. Verifiers declare the level they require; the protocol does not rank providers.

## Public footprint

`IdentityAttested` carries only a credential digest, issuer DID and a status-list pointer so revocation is checkable. Credentials stay with the holder. A wallet is tied to a legal identity by presenting a credential to a verifier, never by writing the link on a public chain.

## Ownership of history

"This history is mine" means: I can sign a fresh verifier challenge as the subject DIDs named in the events and, for higher assurance, those DIDs are bound to an identity credential presented in the same session. Verifiers SHOULD require a recent holder-bound presentation so history cannot be sold or rented together with its keys.

## Key recovery

`KeyRotated` is signed by the old key, or by a recovery set declared in advance (`AuthorityDelegated`, role `recovery`, m-of-n) with a published time lock and a cancellation right for the old key. Fallback: an identity-provider continuity credential, accepted only by verifiers that trust that provider. History stays on the old DIDs; succession is shown by `IdentityLinked`. Smart-account social recovery is one implementation route.
