# 14. Reducers and claim status

Normative. Reducers turn verified events into derived state. They are deterministic: the same events, policy and clock give the same output. Derived state is never stored in an event. Reducers never produce a score or a credit decision.

## Inputs

- **E:** the decrypted events that passed verification steps 0 to 7 (`03-signing-anchoring.md`). Failed events are excluded and listed in the report with the failing check.
- **Policy P:** the verifier's settings (below).
- **now:** the verifier's clock. Reducers MUST NOT read any other clock.
- **asOf (optional):** evaluate the state as it stood at an anchor time. Events with a later anchor time, and pending events, are excluded.

## Event time and order

`t(e)` is the anchor time, or `pending`. Within a stream, order is by `seq`. Across streams, order is by `t(e)`, ties broken by event id in ascending hexadecimal. Reducers MUST use this total order wherever order matters. Pending events sort after all anchored events, by `claimedAt` then id, and are flagged `pending` in every output they touch.

## Policy

| Setting | Meaning |
|---|---|
| `chains` | Accepted chains and confirmation depth |
| `observers` | Trusted observers per procedure (DIDs) |
| `attesters` | Trusted attesters per credential type |
| `freshness` | Maximum age of an observation per procedure |
| `paymentAcceptance` | `asserted`, `corroborated` or `observed` (below) |
| `countPending` | Whether pending events count in totals |
| `requireBindings` | Binding types required before a claim is credited to a DID |
| `keyGrace` | Maximum rotation grace accepted |

Three named reference policies exist so that conformance vectors can run against them:

| Policy | `paymentAcceptance` | `countPending` | `requireBindings` |
|---|---|---|---|
| `permissive` | `asserted` | yes | none |
| `standard` | `corroborated` | no | `tax-id` for `fiscal.registered` |
| `strict` | `observed` | no | `tax-id` for `fiscal.registered` |

## Supersession and correction

An event `e` supersedes `s` when `e` has a valid `supersedes` ref to `s`, signed by the same stream owner or by a representative with authority over that stream. `s` is `superseded` from `t(e)`. `CorrectionIssued` has the same effect and also records the changed fields. A superseded event stays in the output, its claims are excluded from totals, and the superseding event takes its place. An agreement amendment takes effect only when the other party has accepted it (see Agreements).

## Fork detection

A stream is **faulted** when two valid events share a stream and `seq`. Reducers compare only events the verifier can read. A fork between events it cannot read is invisible to it, and the report says so (`06-privacy.md`, Limits). Events anchored before the fork remain valid.

## Obligation state

For an obligation event `O` with obligee and obligor roles fixed by its type:

**Amount.** `amount(O)` starts as the payload amount. A valid `setAmount` effect (see Disputes) replaces it from its resolution time. `LoanRestructured` replaces the schedule from its `effectiveFrom`.

**Links.**
- *Payer link:* a `PaymentRecorded` `P` with `settles` to `O`. Valid if `P` is signed by its payer and `P.payee` is the obligee, or an address or account the obligee declared in `settlementPreference`.
- *Obligee link:* `O` has a `settledBy` ref to `P`. Valid if `O` is signed by the obligee and `P.payee` matches as above.
- A payment attaches to at most one obligation. If `P` has a valid payer link to `O1` and an obligee link from `O2`, `P` attaches to `O1`, the link from `O2` is void, and both are flagged `conflict`. Two obligee links to the same `P` void both and flag `conflict`.
- Each attachment records `linkedBy`: `payer`, `obligee` or `both`.

**Totals.**
- `credits(O)`: sum of valid `CreditNoteIssued` about `O`.
- `claimedPaid(O)`: sum over attached payments that are not superseded or annulled.
- Cash claims linked by `acknowledges` count once; conflicting ones count in no total (`11-settlement-methods.md`). `cashPaid` splits the rest of `claimedPaid` cash into `payeeOnly` (a `ReceiptAsserted`, or a payee link alone), `payerOnly` and `both`.
- `countedPaid(O)`: sum over attached payments whose `payment.settled` claim meets `paymentAcceptance`: `asserted` accepts any valid payment; `corroborated` needs a second party's assertion (the payee's `PaymentConfirmed`, or the payer's acknowledgement of a `ReceiptAsserted`) or an observation; `observed` needs an effective, fresh, confirming observation and no effective negative one. Pending payments count only if `countPending`.
- Refunds (`RefundIssued` about an attached payment) reduce `claimedPaid`, and reduce `countedPaid` under the same acceptance rule as their own settlement.
- Only payments in a currency or asset the obligee listed (at par) count. Others are shown as `unmatchedCurrency`.
- `outstanding(O) = max(0, amount(O) - credits(O) - countedPaid(O))`. A negative result is reported as `overpaid`.

**Status.** One of `open`, `partially-settled`, `settled`, `rejected`, `cancelled`, `superseded`. `rejected` if the latest of `ObligationAccepted` and `ObligationRejected` is a rejection. `cancelled` if a valid `InvoiceCancelled` exists, which is valid only if at its time no payment was attached and no acceptance existed (otherwise it is flagged `invalidCancellation` and ignored).

**Flags.** `overdue` when the due date has passed at `now` and `outstanding > 0`. `retroactive` when `t(O)` is later than the earliest attached payment. `disputed` (below). `conflict`.

**Loans.** Each schedule entry is an instalment with its own `outstanding`, computed the same way from `RepaymentRecorded` events that `settle` the loan with that `instalment`. An instalment is `delinquent` when its due date has passed and `outstanding > 0`. `DefaultDeclared` is `established` only when the four conditions in `01-events.md` hold at its time, otherwise `unestablished`. An unestablished declaration, or one under an open dispute, MUST NOT be reported as an adverse event.

## Claim status

For every `(event, claim)` pair that applies (`13-claims-and-evidence.md`), reducers output:

| Field | Meaning |
|---|---|
| `assertedBy` | Parties whose events assert the claim, with those events |
| `corroboratedBy` | For a claim two roles can assert, the other party's assertion |
| `evidence` | `EvidenceRecorded` events for this pair, with source |
| `observations` | Effective observations (below), including the verifier's own, with observer, procedure, time, result, `stale` |
| `contradictedBy` | Rejections, effective negative observations, and resolver `annul` effects |
| `disputed` | True while an open dispute targets this event or this claim |
| `observed` | True iff there is at least one effective, non-stale, `confirmed` observation and no effective negative observation by a trusted observer |
| `pending` | True if any contributing event is pending |
| `bindingRequired` | A binding type the policy requires, and whether it is satisfied |

**Observations.**
- An `ObservationRecorded` counts only if its observer is trusted for its procedure under `P.observers`, the observer is not among `assertedBy` for that claim, `observedAt` is not later than `t(obs)` (or `now` if pending), and the claim applies to the target.
- For each (observer, procedure), the effective observation is the one with the latest `observedAt`; earlier ones are listed as `superseded`.
- It is `stale` if `now - observedAt` exceeds `P.freshness` for the procedure.
- Results `mismatch`, `not-found` and `cancelled` are negative. `confirmed` is positive. `unreachable` is shown and neither confirms nor contradicts.
- The verifier's own check appears as an observation with `observer: "local"`.
- A claim that has no asserter, like `fiscal.registered`, is credited to a DID only when `P.requireBindings` is satisfied for it. Otherwise it is reported as a fact about a document, with `bindingRequired` unsatisfied.

## Disputes and effects

A `DisputeOpened` `D` is **open** from `t(D)` until a valid `DisputeResolved` that `resolves` it, or a `DisputeWithdrawn`. While open:
- the target event, or only the named `claim`, is `disputed`;
- an obligation with an open dispute on itself or on an attached payment is `disputed`;
- an interpreter MUST NOT count a disputed obligation, payment or declaration as an adverse payment or credit event.

A `DisputeResolved` is valid only if the `authorityCredential` is valid at its time (`04-identity.md`) and its scope covers the target's type and value. Otherwise it is flagged `invalidResolution` and the dispute stays open. Effects apply in order of the resolution's `t`:

| Effect | Fields | Result |
|---|---|---|
| `setAmount` | `target` (obligation event), `amount` | Replaces `amount(O)` from the resolution time |
| `annul` | `target` (event) | The event is `annulled`. Its claims are `contradictedBy` the resolver and excluded from totals |
| `uphold` | `target` (event) | Clears `disputed` for the target. Marked `upheld` |
| `unlink` | `payment`, `from` (obligation) | The payment no longer attaches to that obligation |

Outcomes: `RecordUpheld` implies `uphold` on the target. `RecordCorrected` requires at least one `setAmount` or `unlink` effect. `RecordAnnulled` implies `annul`. `SettledByParties` may carry any effects. `Dismissed` carries none and only closes the dispute. An `AppealFiled` marks the resolution `underAppeal`; it stays effective. A dispute with no `DisputeResponded` after the window in the terms (default 30 days) shows `unanswered`, which neither upholds nor dismisses it.

## Authorisations

An `AuthorisationGranted` `G` is **active** at time `t` if `t(G) <= t`, `validFrom <= t < validUntil`, and no `AuthorisationRevoked` `R` with a `revokes` ref to `G` has `t(R) <= t` and `effectiveFrom <= t`. A presentation to the grant's verifier at `t` is within authorisation if `G` is active at `t` and the request's scope is inside `G.scope`. Revocation never reaches back to disclosures already made.

The protocol cannot make a verifier forget, and the holder's stream is private, so enforcement is by whoever releases data: a holder's software, or a host acting on the holder's behalf, checks `G` before releasing. A host can do that only if the holder has given it read access to the events it filters (`06-privacy.md`). A verifier keeps `G` and its inclusion proof as part of its audit trail.

## Identity and authority state

`bindingValid(did, type, t)` and `authorityValid(signer, stream, event, t)` are defined in `04-identity.md`. Reducers call them with the event's `t(e)` for historic checks and with `now` for present-tense checks, and output which was used.

## Agreements

States: `proposed` (recorded, not accepted by the other party), `active` (accepted, and `effectiveFrom <= t` and before the end), `superseded` (a superseding record was accepted, effective from its own `effectiveFrom`), `terminated` (from `effectiveOn` of a valid `AgreementTerminated`), `expired` (past `effectiveUntil`).

## Verification report

```json
{
  "policy": "standard",
  "asOf": null,
  "now": "2026-12-09T10:00:00Z",
  "events": [{ "id": "urn:vch:evt:sha256:...", "checks": { "schema": "ok", "id": "ok", "signature": "ok", "authority": "ok", "stream": "ok", "anchor": "ok", "refs": "ok" } }],
  "claims": [{ "event": "urn:vch:evt:sha256:...", "claim": "payment.settled", "assertedBy": [], "corroboratedBy": [], "evidence": [], "observations": [], "contradictedBy": [], "disputed": false, "observed": true, "pending": false }],
  "obligations": [{ "event": "urn:vch:evt:sha256:...", "status": "settled", "outstanding": "0.00", "claimedPaid": "125500.00", "countedPaid": "125500.00", "flags": [] }],
  "authorisation": { "grant": "urn:vch:evt:sha256:...", "activeAt": "2026-12-09T10:00:00Z" },
  "roleOverlaps": [{ "party": "did:web:host.example", "roles": ["host", "attester"] }],
  "unreadable": [],
  "limits": ["fork detection covers readable events only"],
  "notVerified": ["goods delivered", "legal validity", "signer's real-world identity"]
}
```

A report is the verifier's own record. It is not an event and is not anchored. A bureau keeps it as its audit trail for what it relied on.
