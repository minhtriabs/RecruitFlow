# Example: Payment Consistency

This example describes a design pattern only. It is not an approved RecruitFlow payment schema or provider integration.

## Invariants
- A payment amount and currency must match the persisted invoice/order expectation.
- A provider notification must be authenticated/verified according to the provider contract.
- The same provider event must not produce multiple state transitions.
- A terminal/paid state must not be overwritten by an invalid or stale event.
- Client redirect parameters are not proof of payment success.

## Conceptual transaction
1. Verify notification authenticity outside the database transaction using the provider's documented mechanism.
2. Begin a database transaction.
3. Resolve the persisted payment using trusted provider/order identifiers.
4. Compare amount and currency against persisted expected values.
5. Insert/claim a unique provider event identity using a database uniqueness rule.
6. Apply a guarded state transition only if the current state permits it.
7. Persist the provider event/result and related invoice/payment state atomically.
8. Commit.
9. Acknowledge only according to the provider's retry/acknowledgment contract.
10. Reconcile ambiguous outcomes with provider status APIs or settlement reports.

## Failure cases to test
- Exact duplicate event.
- Same event ID with altered payload.
- Correct event ID but wrong amount.
- Wrong currency.
- Unknown order/payment reference.
- Out-of-order success/failure events.
- Two concurrent notifications for the same payment.
- Database failure after event claim but before state update.
- Provider timeout with unknown outcome.

## Important boundary
Do not invent signature algorithms, callback fields, event identity semantics, retry windows, or acknowledgment rules. Those must come from the selected provider's current technical contract and merchant configuration.
