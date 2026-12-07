# 05. Disputes

## Flow

`DisputeOpened -> DisputeResponded -> EvidenceSubmitted* -> DisputeResolved -> (AppealFiled -> DisputeResolved)`. Also `DisputeWithdrawn`.

Who can open: any subject named in the event, the signer (to correct), or a party with a standing credential. Opening changes derived status immediately.

Outcomes: `RecordUpheld`, `RecordCorrected`, `RecordAnnulled` (unauthorised or fraudulent), `SettledByParties`, `Dismissed` (no jurisdiction or standing).

## Rules

- **R1** No deletion. Resolutions and corrections are new events that reference the original.
- **R2** An open dispute makes the target and everything derived from it `Disputed`. A conformant interpreter MUST display it as disputed and MUST NOT count it as an adverse payment or credit event. This binds interpreters. The protocol cannot force a lender to comply, but ignoring it is visible and auditable.
- **R3** `DefaultDeclared` follows the preconditions in `01-events.md`.
- **R4** If the respondent does not answer within the window in the terms (default 30 days), the dispute shows `Unanswered`. This neither upholds nor dismisses the claim.
- **R5** Appeals reference the decision. Unless a stay is granted, the decision stays effective with status `Under appeal`.
- **R6** A `CorrectionIssued` by the original signer during an open dispute is linked to it and shown as a voluntary correction after dispute.
- **R7** The subject may attach `SubjectStatementAdded` to any event naming them. Verifiers SHOULD display it.
- **R8** Evidence may be submitted by any named party, the resolver, or an authorised third party. Optional for everyone; encrypted to the parties and the resolver by default.
- **R9** Resolution effects are machine-readable codes. Free-text decisions are stored by commitment. Interpreters never derive state from prose.

## Resolver authority

The invoice or loan names its `disputeTerms` (resolvers). Otherwise the parties may agree on one in `DisputeResponded`. A resolver's power rests on a **resolver authority credential** issued by a court, ADR body, regulator or trade association. It states scope (event types, value cap), jurisdiction, validity period, rules URL and licence reference. `DisputeResolved` embeds the credential so authority and jurisdiction are checkable. Verifiers choose which credential issuers they trust; no central registry is needed.

## Abuse

Frivolous disputes can suppress a legitimate record. Mitigations: standing requirement, `Unanswered` and `Dismissed` outcomes stay visible, optional bond profile. The underlying claim stays displayed as asserted-and-disputed, so a dispute lowers its weight without erasing it.

## Event versus claim

Every report states what was verified: "A signed X; B acknowledged or did not; a transaction exists; a resolver ruled Y." It never states that the debt is true.
