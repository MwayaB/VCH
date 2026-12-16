# 05. Disputes

## Flow

`DisputeOpened -> DisputeResponded -> EvidenceRecorded* -> DisputeResolved -> (AppealFiled -> DisputeResolved)`. Also `DisputeWithdrawn`. Evidence in a dispute is ordinary evidence attached to the claims in dispute (`13-claims-and-evidence.md`).

Who can open: any subject named in the event, the signer (to correct), or a party with a standing credential. Opening changes derived status immediately (`14-reducers.md`). A dispute may target a whole event or one named claim of it.

Outcomes: `RecordUpheld`, `RecordCorrected`, `RecordAnnulled` (unauthorised or fraudulent), `SettledByParties`, `Dismissed` (no jurisdiction or standing).

## Rules

- **R1** No deletion. Resolutions and corrections are new events that reference the original.
- **R2** An open dispute makes the target, or the named claim, `disputed`. A conformant interpreter MUST display it as disputed and MUST NOT count it as an adverse payment or credit event. This binds interpreters. The protocol cannot force a lender to comply, but ignoring it is visible in the verification report and auditable.
- **R3** `DefaultDeclared` follows the preconditions in `01-events.md`.
- **R4** If the respondent does not answer within the window in the terms (default 30 days), the dispute shows `unanswered`. This neither upholds nor dismisses the claim.
- **R5** Appeals reference the decision. Unless a stay is granted, the decision stays effective, marked `underAppeal`.
- **R6** A `CorrectionIssued` by the original signer during an open dispute is linked to it and shown as a voluntary correction after dispute.
- **R7** The subject may attach `SubjectStatementAdded` to any event naming them. Verifiers SHOULD display it.
- **R8** Evidence may be recorded by any named party, the resolver, or an authorised third party, with `EvidenceRecorded`. It is optional for everyone, and encrypted to the parties and the resolver by default.
- **R10** Opening a dispute includes giving the named resolver read access: the opener delivers wraps for the target event and the evidence to the resolver's inbox. A resolver can read only what it is given, and can refuse a dispute it cannot assess.
- **R9** Resolution effects are machine-readable and come from the closed vocabulary below. Free-text decisions are stored by commitment. Interpreters never derive state from prose.

## Effects

| Effect | Fields | Result |
|---|---|---|
| `setAmount` | `target` (obligation event), `amount` | Replaces the obligation's amount from the resolution time |
| `annul` | `target` (event) | The event is annulled. Its claims are contradicted by the resolver and excluded from totals |
| `uphold` | `target` (event) | Clears `disputed` for the target and marks it upheld |
| `unlink` | `payment`, `from` (obligation) | The payment no longer attaches to that obligation |

`RecordUpheld` implies `uphold`. `RecordCorrected` requires at least one `setAmount` or `unlink`. `RecordAnnulled` implies `annul`. `Dismissed` carries no effects. New effects require a spec change, so interpreters never meet an effect they cannot apply.

## Resolver authority

The invoice or loan names its `disputeTerms` (resolvers). Otherwise the parties may agree on one in `DisputeResponded`. A resolver's power rests on a **resolver authority credential** issued by a court, ADR body, regulator or trade association. It states scope (event types, value cap), jurisdiction, validity period, rules URL and licence reference. `DisputeResolved` embeds the credential, and `14-reducers.md` checks it at the resolution's time against the target's type and value. Verifiers choose which credential issuers they trust; no central registry is needed.

## Abuse

Frivolous disputes can suppress a legitimate record. Mitigations: standing requirement, `unanswered` and `Dismissed` outcomes stay visible, optional bond profile. The underlying claim stays displayed as asserted and disputed, so a dispute lowers its weight without erasing it.

## Event versus claim

Every report states what was verified: "A signed X; B accepted or did not; a transaction was observed; a resolver ruled Y." It never states that the debt is true.
