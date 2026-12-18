import { jira, route } from './lib/http';
import { configForRequest, getCurrentProposal } from './lib/store';
import { enqueueDeal, applyDeal } from './lib/deals';

// Plan.md section 9: avi:jira:updated:issue -> async queue -> deal executor.
// The portal panel also enqueues the deal the moment the client approves; the executor runs once per approval id,
// so this trigger is the safety net, and it catches approvals made with JSM's own Approve button.
export const onIssueEvent = async (event) => {
  const key = event?.issue?.key;
  if (!key) return;
  const config = await configForRequest(key);
  if (!config) return;
  const proposal = await getCurrentProposal(key);
  if (!proposal || proposal.applied || !['approved', 'sent'].includes(proposal.status)) return;

  const approvals = await jira.app(route`/rest/servicedeskapi/request/${key}/approval`);
  const approved = (approvals.values || []).find((a) => a.finalDecision === 'approved');
  if (!approved) return;
  await enqueueDeal({ requestKey: key, approvalId: approved.id, source: 'trigger' });
};

export const applyDealConsumer = async (event) => {
  const { requestKey, approvalId, force } = event.body || {};
  try {
    const deal = await applyDeal({ requestKey, approvalId, force: Boolean(force) });
    console.log('Handshake deal', requestKey, approvalId, deal.status || deal.skipped);
  } catch (e) {
    // Rethrow so Forge retries; every finished step is saved, so the retry continues where this one stopped.
    console.error('Handshake deal failed', requestKey, approvalId, e?.message);
    throw e;
  }
};
