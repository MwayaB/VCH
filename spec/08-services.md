# 08. Services and x402

## Service layer

Verification, indexing, attestation, resolution and assessment services publish a service descriptor listing endpoints and accepted `paymentOptions` (`free`, `api-key`, `contract`, `x402`). The core spec never names a payment method. Hosting services are optional (`15-hosts-and-locators.md`). They hold sealed content, see ciphertext, and build no public index. They SHOULD support export in the bundle format (`09-export-bundle.md`) so subjects can leave without a custom migration, and MUST NOT hold content exclusively.

## x402 as an optional profile

As understood at time of writing, x402 uses HTTP 402 to return payment requirements; the client pays in a stablecoin and retries, with a facilitator assisting settlement. Check the current x402 specification before implementing.

**Fits:** per-call payment by software agents with no account setup; matches the stablecoin rails already used for settlement.

**Concerns:**
1. The payment links requester to query on a public chain. Use pseudonymous payers and keep subject identifiers out of payment metadata.
2. Facilitators add a trust and availability dependency.
3. It binds access to specific chains and tokens.
4. It must never gate a subject's access to their own records.

**Recommendation:** define an x402 profile, ship a reference service with it, and ship one non-x402 option alongside to prove independence.

## Governance (lightweight)

Spec lives in this repo. Changes by pull request, with decisions recorded in `DECISIONS.md`. Versions use the `vch` field and coexist; verifiers declare which they support. Extensions use reverse-DNS type names. Sector and jurisdiction rules ship as profiles. The anchor contract is immutable, so there is nothing to upgrade. Trust lists (identity providers, resolvers, anchors) belong to verifiers, never to the core.
