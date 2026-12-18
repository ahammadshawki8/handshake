import { jira, route } from './http';
import { listConfigs, getCurrentProposal, saveProposal } from './store';
import { loadPlan } from './trades';
import { planHash } from './scope-model';
import { describePlanChanges, internalOptionFor } from './proposal-model';
import { approversFieldId } from './proposals';

// The client side (Plan.md F5) and the stale-proof approval (F6).
// Everything returned from here reaches a client: only the client-safe copy, never hours, rates or keys.

// Which connected project owns this portal request? Matched by the desk's project key.
export async function configForRequest(requestKey) {
  const prefix = String(requestKey || '').replace(/-\d+$/, '');
  const configs = await listConfigs();
  return configs.find((c) => c.desk?.projectKey === prefix) || null;
}

const names = (people) => people.map((p) => p.displayName).join(' or ');

function clientView({ config, proposal, accountId, notice = null }) {
  const approvers = (config.approvers || []).filter((a) => (proposal?.approverIds || config.approvers.map((x) => x.accountId)).includes(a.accountId));
  const base = { handshake: true, approverNames: names(approvers), price: config.price, notice };
  if (!proposal) return { ...base, state: 'preparing' };
  return {
    ...base,
    state: proposal.status, // sent | approved | void | declined | superseded
    number: proposal.number,
    title: proposal.request.summary,
    options: proposal.clientOptions,
    chosenOptionId: proposal.chosenOptionId || null,
    canChoose: proposal.status === 'sent' && (proposal.approverIds || []).includes(accountId),
    decidedAt: proposal.decidedAt || null,
  };
}

async function comment(requestKey, body, isPublic) {
  await jira.app(route`/rest/servicedeskapi/request/${requestKey}/comment`, { method: 'POST', body: { public: isPublic, body } });
}

// F6: is the plan still the one the proposal was built on? If not, void the proposal and tell both sides.
async function checkFresh(config, proposal, who) {
  const { items } = await loadPlan(config.projectKey);
  const hash = planHash(items, config);
  if (hash === proposal.planHash) return { fresh: true, proposal };
  const changes = describePlanChanges(proposal.planItems || [], items);
  const reason = changes.length ? `The plan changed: ${changes.join('; ')}.` : 'The plan changed after the options were sent.';
  const voided = { ...proposal, status: 'void', voidReason: reason, decidedAt: new Date().toISOString(), voidedWhile: who };
  await saveProposal(voided);
  // Take the approver off the open approval, so JSM's own Approve button cannot sign stale options. Sending again restores it.
  await jira.app(route`/rest/api/3/issue/${proposal.requestKey}`, { method: 'PUT', body: { fields: { [await approversFieldId()]: [] } } });
  await comment(
    proposal.requestKey,
    `Handshake refused an approval of proposal ${proposal.number}${who ? ` by ${who}` : ''}. ${reason} Fresh options are ready on the Trade Board.`,
    false,
  );
  await comment(proposal.requestKey, `Your agency's plan changed while you were deciding, so these options are out of date. They are preparing fresh ones. Nothing has been agreed yet.`, true);
  return { fresh: false, proposal: voided };
}

// What the portal panel shows. Also runs the F6 check, so a stale proposal is never shown as open.
export async function getClientView({ requestKey, accountId }) {
  const config = await configForRequest(requestKey);
  if (!config) return { handshake: false };
  let proposal = await getCurrentProposal(requestKey);
  let notice = null;
  if (proposal?.status === 'sent') {
    const check = await checkFresh(config, proposal, null);
    proposal = check.proposal;
    if (!check.fresh) notice = 'stale';
  }
  return clientView({ config, proposal, accountId, notice });
}

async function pendingApprovalId(requestKey) {
  const res = await jira.app(route`/rest/servicedeskapi/request/${requestKey}/approval`);
  const pending = (res.values || []).find((a) => a.finalDecision === 'pending');
  if (!pending) throw new Error('There is no approval waiting on this request.');
  return pending.id;
}

async function guard({ requestKey, accountId }) {
  const config = await configForRequest(requestKey);
  if (!config) throw new Error('Handshake does not manage this request.');
  const proposal = await getCurrentProposal(requestKey);
  if (!proposal) throw new Error('Your agency has not sent options yet.');
  if (!(proposal.approverIds || []).includes(accountId)) {
    throw new Error(`Only ${names(config.approvers || []) || 'the client approver'} can decide on these options.`);
  }
  const who = (config.approvers || []).find((a) => a.accountId === accountId)?.displayName || 'the client';
  return { config, proposal, who };
}

// One tap: check the plan is unchanged, then record the native JSM approval as the approver (offline impersonation).
export async function approveOption({ requestKey, accountId, optionId }) {
  const { config, proposal, who } = await guard({ requestKey, accountId });
  if (proposal.status === 'approved') {
    if (proposal.chosenOptionId === optionId) return clientView({ config, proposal, accountId });
    throw new Error('An option was already approved for this request.');
  }
  if (proposal.status !== 'sent') return clientView({ config, proposal, accountId });
  const option = internalOptionFor(proposal, optionId);
  if (!option) throw new Error('That option is no longer available.');

  const check = await checkFresh(config, proposal, who);
  if (!check.fresh) return clientView({ config, proposal: check.proposal, accountId, notice: 'stale' });

  const approvalId = await pendingApprovalId(requestKey);
  const chosen = { ...proposal, chosenOptionId: optionId, chosenAt: new Date().toISOString(), chosenBy: accountId };
  await saveProposal(chosen); // the executor (F7) reads the choice when the approval event arrives
  try {
    await jira.as(accountId)(route`/rest/servicedeskapi/request/${requestKey}/approval/${approvalId}`, { method: 'POST', body: { decision: 'approve' } });
  } catch (e) {
    await saveProposal({ ...proposal });
    throw new Error(`Jira did not accept the approval: ${e.message}`);
  }
  const approved = { ...chosen, status: 'approved', decidedAt: new Date().toISOString() };
  await saveProposal(approved);
  const picked = proposal.clientOptions.find((c) => c.id === optionId);
  await comment(requestKey, `${who} approved: ${picked.title}. ${picked.priceLine} Your agency is updating the plan and the contract.`, true);
  return clientView({ config, proposal: approved, accountId });
}

// None of the options work: decline the native approval as the approver and pass the note to the agency.
export async function declineOptions({ requestKey, accountId, note }) {
  const { config, proposal, who } = await guard({ requestKey, accountId });
  if (proposal.status !== 'sent') return clientView({ config, proposal, accountId });
  const approvalId = await pendingApprovalId(requestKey);
  await jira.as(accountId)(route`/rest/servicedeskapi/request/${requestKey}/approval/${approvalId}`, { method: 'POST', body: { decision: 'decline' } });
  const text = String(note || '').trim().slice(0, 1000);
  const declined = { ...proposal, status: 'declined', decidedAt: new Date().toISOString(), declineNote: text };
  await saveProposal(declined);
  await comment(requestKey, `${who} declined the options.${text ? ` Their note: "${text}"` : ''}`, true);
  return clientView({ config, proposal: declined, accountId });
}
