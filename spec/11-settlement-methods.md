# 11. Settlement methods

How a payment is cited and checked for each way value can move. The core defines one shape: `settlement` is `{ method, ref }` (`03-signing-anchoring.md`). This file says what a method profile must define, and gives reference profiles for on-chain, mobile money, bank transfer and cash.

Status: the on-chain profile is concrete. The mobile money and bank profiles are drafts. Their field names are placeholders until they are checked against real operator and bank statements, receipts and interfaces. That check is an external dependency and does not block Phase A.

Evidence for a settlement is recorded with `EvidenceRecorded` against the claim `payment.settled`, and checks are recorded as observations (`13-claims-and-evidence.md`). There are no grades.

## At a glance

| | On-chain (EVM) | Mobile money | Bank transfer | Cash |
|---|---|---|---|---|
| `method` | `eip155:<chain id>` | `mobile-money/<operator>-<country>` | `bank/<scheme>-<country>` | `cash` |
| `ref` | `txHash`, plus `logIndex` for tokens | The operator's transaction reference | The bank's transaction reference | None |
| Parties identified by | DID (`did:pkh`) | Account reference (salted commitment) | Account reference (salted commitment) | DID, or none |
| What a verifier can check alone | Everything. The chain is public | Nothing | Nothing | Nothing |
| Evidence kinds | None needed | `operator-record`, `attestation`, `document` | `operator-record`, `attestation`, `document` | None |
| Observation procedure | `evm/tx-check` | `mobile-money/record-check`, `mobile-money/statement-import` | `bank/record-check`, `bank/statement-import` | None |
| Can be reversed after the fact | Not after finality | Sometimes, by the operator | Sometimes, by recall | No record to reverse |
| Who sees the record | Everyone | The operator and the parties | The bank and the parties | The parties |

## What a method profile must define

1. **Method id.** A namespaced string. Chains use their CAIP-2 id. Rails use `<type>/<operator>-<country>`, with the country as a lowercase ISO 3166-1 alpha-2 code.
2. **`ref`.** The locator for one payment in that method's own terms.
3. **Party identification.** DID, or an account reference (see Common rules).
4. **Evidence kinds and observation procedures.** Which evidence can be recorded, which procedures a verifier or attester runs, from what source, and what a `confirmed` result shows and does not show.
5. **Finality.** When a settlement counts. A reducer does not count a settlement before it is final under the profile.
6. **Reversals.** How a reversal or recall happens in that method, and the window in which it can.
7. **Trust.** Whose keys or attestations a verifier needs, taken from the verifier's own policy.
8. **Privacy.** Who can see the underlying record, and what the profile keeps out of events.

## Common rules

- **Binding to an obligation.** The payer signs `PaymentRecorded` with a `settles` ref when the payer has a key. When the payer has none (typical for mobile money and bank payers), the obligee links with a `settledBy` ref. That link is a single party's assertion until the payer or a trusted observer corroborates it (see `01-events.md`).
- **Amount and currency.** Amounts are decimal strings. Currency is an ISO 4217 code or a CAIP-19 asset id. Each method listed in an invoice's `settlementPreference` settles the invoice at par.
- **Receiver check.** The receiver must match an entry for this method in the invoice's `settlementPreference`, or an address or account the obligee proved control of. For account references, the verifier needs the salt to recompute the commitment from the `payTo` value.
- **Account references.** `{ "account": { "method": "...", "commit": "sha256:..." } }`. `commit` is `SHA-256(salt || identifier)` for a normalised identifier: phone numbers in E.164 form, IBANs without spaces in upper case. The salt is shared only with a verifier who needs it. An unsalted hash is not enough, since phone numbers are easy to enumerate.
- **Time.** Settlement time comes from the method's own record (block time, operator timestamp), not from `claimedAt`.
- **Reversals are new events.** A reversal or refund is recorded with `RefundIssued`, which carries its own `settlement`. The original is never edited (`05-disputes.md`, R1).
- **Evidence is optional and held by the holder.** Presenting an event does not require revealing `ref`. A holder who withholds `ref` withholds the verifier's ability to check the settlement.

## On-chain (EVM reference profile)

- **Method id.** `eip155:<chain id>`, for example `eip155:100` for Gnosis Chain.
- **`ref`.** `{ "txHash": "0x...", "logIndex": 3 }`. `logIndex` is present for token transfers and omitted for native-asset transfers.
- **Parties.** `did:pkh:eip155:<chain id>:<address>`.
- **Procedure `evm/tx-check`.** Using its own node or provider, the verifier fetches the transaction receipt and confirms the transaction succeeded and is final. For a token transfer, the log at `logIndex` must come from the token contract named in the currency, with `from` the payer, `to` the receiver and the value matching the amount. For a native transfer, the transaction's `from`, `to` and `value` are checked. A relayed transaction counts, because the payer is the transfer's `from`, not the transaction's sender. A native value moved by a contract call, with no transfer log, is not supported in v0.1.
- **Evidence.** None needed. The chain is the evidence. The verifier's own check appears as a local observation, and an attester may record an `ObservationRecorded`.
- **Finality.** A confirmation depth chosen by the verifier policy. A chain profile gives a default.
- **Reversals.** None at protocol level. A refund is a new transfer plus `RefundIssued`.
- **Privacy.** The transaction is public: amounts, addresses and timing are visible to everyone. Fresh or pairwise addresses reduce linkage (`06-privacy.md`). The obligation id should not go into public calldata unless the issuer accepts that link being public.
- **Other chains.** A non-EVM chain needs its own profile with its CAIP-2 id, locator and finality rule.

## Mobile money (draft)

- **Method id.** `mobile-money/<operator>-<country>`, for example `mobile-money/airtel-mw`. A published profile fixes each id.
- **`ref`.** `{ "reference": "<operator transaction id>" }`.
- **Parties.** Account references. Mobile money payers usually have no DID.
- **Evidence kinds.**
  - `operator-record`: the operator signed a canonical record of the transaction (reference, payer account, payee account, amount, currency, time). This is an assumption about what operators could offer. The profile has to be checked against what they do offer.
  - `attestation`: an attester retrieved the transaction through authenticated access to the operator, with the account holder's consent, and signed a credential naming the account commitment, the period, the transaction references, the amounts and the retrieval time.
  - `document`: a statement file the holder uploads (a PDF, a screenshot, an SMS). It can be kept as a committed document, but it was editable before commitment, so it supports nothing on its own.
- **Procedures.** `mobile-money/record-check` verifies an `operator-record` signature against a key the verifier trusts. `mobile-money/statement-import` is the attester's own check. Each is recorded as an observation by an observer the verifier trusts.
- **Finality.** When the operator's transaction state is complete and its reversal window has passed. The window has to be established per operator.
- **Reversals.** Operators can reverse transactions in some cases. A reversal is a new event, as in the common rules.
- **Privacy.** The operator holds the full record. VCH events carry salted commitments, not account numbers. An attester sees the statement it imports, which is why consent is part of the evidence.

## Bank transfer (draft)

- **Method id.** `bank/<scheme>-<country>`, or `bank/<scheme>` for international schemes such as `bank/swift`.
- **`ref`.** `{ "reference": "<bank's transaction or end-to-end reference>" }`.
- **Parties.** Account references over the normalised account identifier.
- **Evidence kinds and procedures.** As for mobile money: a bank-signed confirmation (`operator-record`), or an import through an authenticated bank data connection with the account holder's consent, where such interfaces exist (`attestation`). Procedures are `bank/record-check` and `bank/statement-import`.
- **Finality.** Depends on the payment scheme. The profile states when a transfer can still be recalled.
- **Reversals.** Recalls and returns are new events.
- **Privacy.** As for mobile money. A bank account is usually tied to a verified identity, but that is not part of the settlement record. It is an identity signal only if the bank or an attester says so.

## Cash and unrecorded methods

`{ "method": "cash", "ref": {} }`. Nobody can check a cash payment itself, so there is no observation procedure. The claim `payment.settled` is asserted by the payer, and corroborated if the payee adds `PaymentConfirmed`. Evidence is optional. A tax receipt does not change how a cash payment is checked. It evidences the sale, whatever the method (`12-receipts.md`). The value of cash in a history is mutual assertion, not proof.

### Cash claims, either side first

| Recorded first by | First claim | Corroboration |
|---|---|---|
| Payer | `PaymentRecorded` | `PaymentConfirmed` |
| Payee | `ReceiptAsserted` | `PaymentRecorded` with an `acknowledges` ref to it |

- An acknowledgement is valid only if the signer is the payer, matches `payer` when the receipt names one, and `payee`, `amount` and `currency` are equal. If both events carry `settles`, they name the same obligation.
- A linked pair is one payment, attached and counted once.
- A mismatch, or two acknowledgements of one receipt, flags every event involved `conflict`. None of them counts, and no version is preferred.
- A `PaymentRecorded` with `settles` still implies `ObligationAccepted`. Applications MUST say so before the payer signs.
- A payee answering an existing `PaymentRecorded` MUST use `PaymentConfirmed`, not `ReceiptAsserted`.
- Unsigned statements, such as a guest pressing "I paid", are not events and MUST NOT be reported as claims.
- A receipt SHOULD NOT carry a guest's name or contact details without their agreement.
- Reports keep cash amounts apart as payee only, payer only or both (`cashPaid`), show each claim's anchor time beside `receivedAt`, and give no score. Two signatures are mutual assertion, not proof that cash moved.

## Adding a method

A new profile defines the eight items above and ships test vectors for its procedures. Until it has a published profile, a verifier reports a payment on that method as asserted only (`03-signing-anchoring.md`).

## External dependencies (not blocking)

- Whether operators and banks offer signed records or authenticated data access, and in what form. Answering that needs real conversations and real statements.
- How an obligee proves control of a rail account for the receiver check: an operator attestation, a test payment, or something else.
- Reversal windows and finality rules for each operator and bank.
- Identifier normalisation beyond phone numbers and IBANs, so commitments match across parties.
