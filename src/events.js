// Phase 1 stubs for event-driven work (Plan.md features F6 and F7).

export const onIssueEvent = async (event) => {
  // TODO(Phase 2): detect approval of a change request, check the plan hash, enqueue the deal.
  console.log('Handshake issue event', event?.eventType, event?.issue?.key);
};

export const applyDeal = async (event) => {
  // TODO(Phase 2): idempotent deal executor keyed on the approval.
  console.log('Handshake apply deal', JSON.stringify(event?.body ?? {}));
};
