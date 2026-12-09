# 11. Settlement methods

How a payment is cited and graded for each way value can move. The core defines one shape: `settlement` is `{ method, ref, evidence }` (see `03-signing-anchoring.md`). This file says what a method profile must define, and gives reference profiles for on-chain, mobile money, bank transfer and cash.

Status: the on-chain profile is concrete. The mobile money and bank profiles are drafts. Their field names are placeholders until they are checked against real operator and bank statements, receipts and interfaces.

## At a glance

| | On-chain (EVM) | Mobile money | Bank transfer | Cash |
|---|---|---|---|---|
| `method` | `eip155:<chain id>` | `mobile-money/<operator>-<country>` | `bank/<scheme>-<country>` | `cash` |
| `ref` | `txHash`, plus `logIndex` for tokens | The operator's transaction reference | The bank's transaction reference | None |
| Parties identified by | DID (`did:pkh`) | Account reference (salted commitment) | Account reference (salted commitment) | DID, or none |
| What a verifier can check alone | Everything. The chain is public | Nothing | Nothing | Nothing |
| Evidence that raises the grade | None needed | Operator signature, attested import | Bank signature, attested import | None |
| Typical grade | E2 | E0, up to E2 or E3 with evidence | E0, up to E2 or E3 with evidence | E0, E1 with acknowledgement |
| Can be reversed after the fact | Not after finality | Sometimes, by the operator | Sometimes, by recall | No record to reverse |
| Who sees the record | Everyone | The operator and the parties | The bank and the parties | The parties |

## What a method profile must define

1. **Method id.** A namespaced string. Chains use their CAIP-2 id. Rails use `<type>/<operator>-<country>`, with the country as a lowercase ISO 3166-1 alpha-2 code.
2. **`ref`.** The locator for one payment in that method's own terms.
3. **Party identification.** DID, or an account reference (see Common rules).
4. **The check.** What a verifier can confirm from `ref` alone, and which evidence types the method supports.
5. **Finality.** When a settlement counts. A verifier does not count a settlement as paid before it is final.
6. **Reversals.** How a reversal or recall happens in that method, and the window in which it can.
7. **Trust.** Whose keys or attestations a verifier needs, taken from the verifier's own trust lists.
8. **Privacy.** Who can see the underlying record, and what the profile keeps out of events.

## Common rules

- **Binding to an invoice.** The payer signs `PaymentRecorded` with a `settles` ref when the payer has a key. When the payer has none (typical for mobile money and bank payers), the issuer links with a `settledBy` ref. That link is E0 until the payer acknowledges it (see `01-events.md`).
- **Amount and currency.** Amounts are decimal strings. Currency is an ISO 4217 code or a CAIP-19 asset id. Each method listed in an invoice's `settlementPreference` settles the invoice at par.
- **Receiver check.** The receiver must match an entry for this method in the invoice's `settlementPreference`, or an address or account the issuer proved control of. For account references, the verifier needs the salt to recompute the commitment from the `payTo` value.
- **Account references.** `{ "account": { "method": "...", "commit": "sha256:..." } }`. `commit` is `SHA-256(salt || identifier)` for a normalised identifier: phone numbers in E.164 form, IBANs without spaces in upper case. The salt is shared only with a verifier who needs it. An unsalted hash is not enough, since phone numbers are easy to enumerate.
- **Time.** Settlement time comes from the method's own record (block time, operator timestamp), not from `claimedAt`.
- **Reversals are new events.** A reversal or refund is recorded with `RefundIssued` and, where value moves, a new `PaymentRecorded`. The original is never edited (see `05-disputes.md`, R1).
- **Evidence is optional and held by the holder.** Presenting an event does not require revealing `ref` or `evidence`. A holder who withholds `ref` withholds the E2 grade.

## On-chain (EVM reference profile)

- **Method id.** `eip155:<chain id>`, for example `eip155:100` for Gnosis Chain.
- **`ref`.** `{ "txHash": "0x...", "logIndex": 3 }`. `logIndex` is present for token transfers and omitted for native-asset transfers.
- **Parties.** `did:pkh:eip155:<chain id>:<address>`.
- **The check.** Using its own node or provider, the verifier fetches the transaction receipt and confirms the transaction succeeded and is final. For a token transfer, the log at `logIndex` must come from the token contract named in `asset`, with `from` the payer, `to` the receiver and the value matching the amount. For a native transfer, the transaction's `from`, `to` and `value` are checked. A relayed transaction counts, because the payer is the transfer's `from`, not the transaction's sender. A native value moved by a contract call, with no transfer log, is not supported in v0.1.
- **Evidence.** None needed. The chain is the evidence. Grade E2.
- **Finality.** A confirmation depth chosen by the verifier. A chain profile gives a default.
- **Reversals.** None at protocol level. A refund is a new transfer plus `RefundIssued`.
- **Privacy.** The transaction is public: amounts, addresses and timing are visible to everyone. Fresh or pairwise addresses reduce linkage (see `06-privacy.md`). The invoice id should not go into public calldata unless the issuer accepts that link being public.
- **Other chains.** A non-EVM chain needs its own profile with its CAIP-2 id, locator and finality rule.

## Mobile money (draft)

- **Method id.** `mobile-money/<operator>-<country>`, for example `mobile-money/airtel-mw`. A published profile fixes each id.
- **`ref`.** `{ "reference": "<operator transaction id>" }`.
- **Parties.** Account references. Mobile money payers usually have no DID.
- **The check.** A verifier can confirm nothing from `ref` alone. Everything depends on evidence.
- **Evidence.**
  - `operator-signature`: the operator signs a canonical record of the transaction (reference, payer account, payee account, amount, currency, time). This is an assumption about what operators could offer. The profile has to be checked against what they do offer.
  - `attestation`: an attester retrieved the transaction through authenticated access to the operator, with the account holder's consent, and signs a credential naming the account commitment, the period, the transaction references, the amounts and the retrieval time.
  - A statement file the holder uploads (a PDF, a screenshot, an SMS) can be kept as a committed document, but it was editable before commitment, so it stays E0 unless an attester vouches for it.
- **Grades.** E0 by default. E2 with an operator signature from a key the verifier trusts. E3 with an attestation from an attester the verifier trusts.
- **Finality.** When the operator's transaction state is complete and its reversal window has passed. The window has to be established per operator.
- **Reversals.** Operators can reverse transactions in some cases. A reversal is a new event, as in the common rules.
- **Privacy.** The operator holds the full record. VCH events carry salted commitments, not account numbers. An attester sees the statement it imports, which is why consent is part of the evidence.

## Bank transfer (draft)

- **Method id.** `bank/<scheme>-<country>`, or `bank/<scheme>` for international schemes such as `bank/swift`.
- **`ref`.** `{ "reference": "<bank's transaction or end-to-end reference>" }`.
- **Parties.** Account references over the normalised account identifier.
- **The check.** Nothing from `ref` alone, as with mobile money.
- **Evidence.** `operator-signature` is a bank-signed confirmation of the transfer. `attestation` is an import through an authenticated bank data connection with the account holder's consent, where such interfaces exist.
- **Grades.** As for mobile money.
- **Finality.** Depends on the payment scheme. The profile states when a transfer can still be recalled.
- **Reversals.** Recalls and returns are new events.
- **Privacy.** As for mobile money. A bank account is usually tied to a verified identity, but that is not part of the settlement record. It is an identity signal only if the bank or an attester says so.

## Cash and unrecorded methods

`{ "method": "cash", "ref": {} }`, with no evidence. Nobody can check a cash payment independently, so it is E0: a claim by the signer. Counterparty acknowledgement adds E1, through the payer's signed `settles` ref or `InvoiceAccepted`, or the payee's `PaymentConfirmed`. The value of cash in a history is mutual acknowledgement, not proof. A tax receipt does not change how a cash payment is graded. It evidences the sale, whatever the method. See `12-receipts.md`.

## Adding a method

A new profile defines the eight items above, and ships test vectors for its check. Until it has a published profile, a verifier grades the method E0 (see `03-signing-anchoring.md`).

## Open questions

- Do operators and banks offer signed records or authenticated data access, and in what form? Answering that needs real conversations and real statements.
- How an issuer proves control of a rail account for the receiver check: an operator attestation, a test payment, or something else.
- Reversal windows and finality rules for each operator and bank.
- Identifier normalisation beyond phone numbers and IBANs, so commitments match across parties.
