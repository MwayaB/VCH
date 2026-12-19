# VCH JSON Schemas (v0.1)

Machine-readable form of `spec/02-schemas.md` and `spec/16-sealing-and-delivery.md` (JSON Schema draft 2020-12). If a schema and the spec disagree, that is a bug: fix both in the same change.

## Files

| File | Validates |
|---|---|
| `common.schema.json` | Shared types: event ids, digests, DIDs, amounts, currencies, method ids, proofs, settlements, document references, anchor references, inclusion proofs, key wraps, the padded digest list |
| `envelope.schema.json` | The inner envelope: structure, `payload` or `payloadCommitment`, `seq`/`prev`, the padded digest count, and the refs each core event type may and must carry |
| `payloads.schema.json` | One definition per core event type, for the decrypted payload. Use `payloads.schema.json#/$defs/<EventType>` |
| `event-types.json` | Registry of the 36 core event types: family, signer, payload schema, refs, claims asserted |
| `sealed-event.schema.json` | A sealed event: an id, a nonce and ciphertext, and nothing else |
| `delivery.schema.json` | A delivery message: one recipient's wraps, plus the sealed event or a hint |
| `delivery-receipt.schema.json` | An inbox operator's signed receipt |
| `key-agreement-statement.schema.json` | A DID's signed key-agreement keys, inbox and validity |
| `credential-claims.schema.json` | Decoded claims of `PersonIdentity`, `LegalEntity` and `Representation` credentials |
| `request.schema.json`, `response.schema.json` | Full-disclosure profile messages |
| `presentation.schema.json` | A verifier presentation |
| `bundle-manifest.schema.json` | `manifest.json` of an export bundle |
| `policy.schema.json` | A verifier's policy (input to the reducers) |
| `verification-report.schema.json` | A verification report |
| `locator-record.schema.json` | A private locator hint, keyed by event id |

`$id` values use this repository's raw GitHub URLs. Schemas refer to each other by relative path.

## What schemas check, and what they do not

They check structure: required fields, types, patterns (ids, digests, amounts, DIDs, durations, base64url lengths), enums, and conditional rules that can be written in JSON Schema (for example `seq` 0 has no `prev`, `RecordCorrected` needs a `setAmount` or `unlink` effect, recovery rotations need approvals, a digest list has a power-of-two count).

The sealed event, the key wrap and the delivery message reject extra fields on purpose. A cleartext `type`, `stream` or recipient field would leak the metadata that sealing exists to hide.

A few rules cannot be written in JSON Schema. They are checked by the **semantic tests** and listed in `fixtures/invalid/semantic.json`:
- digest lists are sorted ascending;
- a delivery message's `sealed.id` equals its `id`;
- every key id in a key-agreement statement, and its proof key, belongs to the statement's DID, and no listed key is also revoked.

They do **not** check anything that needs computation or other events: that an id is the hash of its envelope, signatures, decryption, anchors, that a ref points at an event of the right type, that an amount is greater than zero, or any reducer rule. Those are verification steps 0 to 7 and `spec/14-reducers.md`, implemented in later Phase B deliverables.

**Passing these tests shows structural conformance only. It is not evidence that the sealing construction is correct or secure.** That needs the independent cryptographic review and the adversarial test vectors in `PHASE-B-SCOPE.md`.

Payloads accept unknown fields, as the spec requires. Envelopes, messages and sealing objects do not.

## Tests

```bash
cd schemas
npm install
npm test
```

The tests (`test/schemas.test.mjs`, Ajv in strict mode) check that:

1. every schema compiles;
2. the registry, the envelope's event-type list, the payload definitions and the fixtures list the same event types;
3. every valid fixture validates (payloads, envelopes, messages, sealing and delivery objects);
4. every invalid case is rejected, each for its intended reason;
5. valid fixtures pass the semantic checks, and the semantic invalid cases pass JSON Schema and fail their check;
6. every JSON example in `spec/` and `examples/` is mapped to a schema (or explicitly skipped) and validates, after placeholder expansion.

## Fixtures

- `fixtures/valid/payloads/<EventType>.json`: one payload per core event type.
- `fixtures/valid/envelopes/`: one inner envelope per core event type with its required refs, plus cases for a public payload, `seq` 0, an EIP-712 proof, two proofs, an extension type, and repeated `settledBy` refs.
- `fixtures/valid/sealing/`: a sealed event, a wrap, delivery messages, a receipt, and key-agreement statements (single key, several devices with a recovery key, and an EIP-712 statement for a `did:pkh`).
- `fixtures/valid/other/`: messages, a presentation, a bundle manifest, the three reference policies, a verification report, credentials, a locator record.
- `fixtures/invalid/cases.json`: instances that MUST be rejected, each with its target schema.
- `fixtures/invalid/semantic.json`: instances that pass JSON Schema and MUST fail a named semantic check.

The invalid files are language-neutral, so other implementations can reuse them. There are 101 valid fixtures, 121 invalid cases and 5 semantic cases.

Fixtures are **syntactically** valid. Their ids, digests, nonces, wraps, ciphertext and signatures are well-formed placeholders, not real hashes, encryptions or signatures. Cryptographic vectors come with the core library.

## Adding to the schemas

- A **profile** adds a namespaced event type (`<reverse-DNS>/<PascalCaseName>`), claim, evidence kind, procedure or credential type with its own schema set and fixtures. It does not edit the core files.
- A **core change** needs a spec change, a schema change, fixtures (valid and invalid) and a decision-log entry together.
