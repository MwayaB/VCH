# VCH JSON Schemas (v0.1)

Machine-readable form of `spec/02-schemas.md` (JSON Schema draft 2020-12). If a schema and the spec disagree, that is a bug: fix both in the same change.

## Files

| File | Validates |
|---|---|
| `common.schema.json` | Shared types: event ids, digests, DIDs, amounts, currencies, method ids, proofs, settlements, document references, anchor references, inclusion proofs |
| `envelope.schema.json` | The event envelope: structure, `payload` or `payloadCommitment`, `seq`/`prev`, and the refs each core event type may and must carry |
| `payloads.schema.json` | One definition per core event type, for the decrypted payload. Use `payloads.schema.json#/$defs/<EventType>` |
| `event-types.json` | Registry of the 36 core event types: family, signer, payload schema, refs, claims asserted |
| `credential-claims.schema.json` | Decoded claims of `PersonIdentity`, `LegalEntity` and `Representation` credentials |
| `request.schema.json`, `response.schema.json` | Full-disclosure profile messages |
| `presentation.schema.json` | A verifier presentation |
| `bundle-manifest.schema.json` | `manifest.json` of an export bundle |
| `policy.schema.json` | A verifier's policy (input to the reducers) |
| `verification-report.schema.json` | A verification report |
| `locator-record.schema.json` | A locator hint |

`$id` values use this repository's raw GitHub URLs. Schemas refer to each other by relative path.

## What schemas check, and what they do not

They check structure: required fields, types, patterns (ids, digests, amounts, DIDs, durations), enums, and conditional rules that can be written in JSON Schema (for example `seq` 0 has no `prev`, `RecordCorrected` needs a `setAmount` or `unlink` effect, recovery rotations need approvals).

They do **not** check anything that needs computation or other events: that an id is the hash of its envelope, signatures, anchors, that a ref points at an event of the right type, that an amount is greater than zero, or any reducer rule. Those are verification steps 2 to 7 and `spec/14-reducers.md`, implemented in later Phase B deliverables.

Payloads accept unknown fields, as the spec requires. Envelopes and messages do not.

## Tests

```bash
cd schemas
npm install
npm test
```

The tests (`test/schemas.test.mjs`, Ajv in strict mode) check that:

1. every schema compiles;
2. the registry, the envelope's event-type list, the payload definitions and the fixtures list the same event types;
3. every valid fixture validates;
4. every invalid case is rejected;
5. every JSON example in `spec/` and `examples/` is mapped to a schema (or explicitly skipped) and validates, after placeholder expansion. Examples contain `...` placeholders, so the test replaces them with well-formed values first.

## Fixtures

- `fixtures/valid/payloads/<EventType>.json`: one payload per core event type.
- `fixtures/valid/envelopes/`: one envelope per core event type with its required refs, plus cases for a public payload, `seq` 0, an EIP-712 proof, two proofs, an extension type, and repeated `settledBy` refs.
- `fixtures/valid/other/`: messages, a presentation, a bundle manifest, the three reference policies, a verification report, credentials, a locator record.
- `fixtures/invalid/cases.json`: instances that MUST be rejected, each with its target schema. The file is language-neutral, so other implementations can reuse it.

Fixtures are **syntactically** valid. Their ids, digests and signatures are well-formed placeholders, not real hashes or signatures. Cryptographic vectors come with the core library.

## Adding to the schemas

- A **profile** adds a namespaced event type (`<reverse-DNS>/<PascalCaseName>`), claim, evidence kind, procedure or credential type with its own schema set and fixtures. It does not edit the core files.
- A **core change** needs a spec change, a schema change, fixtures (valid and invalid) and a decision-log entry together.
