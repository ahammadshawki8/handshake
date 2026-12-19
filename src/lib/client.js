import { jira, route } from './http';
import { getCurrentProposal, saveProposal, configForRequest, getDealForRequest } from './store';
import { joinNames } from './solver';
import { enqueueDeal } from './deals';
import { loadPlan } from './trades';
import { planHash } from './scope-model';
import { describePlanChanges, internalOptionFor, addOffer, closeOpenOffer, openOffer, withAgreedPrice, checkPrice, cleanNote, clientOffers } from './proposal-model';
import { usd } from './solver';
import { approversFieldId } from './proposals';

// The client side (Plan.md F5) and the stale-proof approval (F6).
// Everything returned from here reaches a client: only the client-safe copy, never hours, rates or keys.


const names = (people) => people.map((p) => p.displayName).join(' or ');

// The applied change in the client's words: task names only, no keys or hours.
function appliedText(deal) {
  if (deal?.status !== 'applied') return null;
  const added = deal.changes.filter((x) => x.type === 'added');
  const moved = deal.changes.filter((x) => x.type === 'moved').map((x) => x.summary);
  const first = added.map((a) => (a.deferred ? `${a.summary} is planned for phase 2.` : `${a.summary} is in your plan.`)).join(' ');
  return `${first}${moved.length ? ` ${joinNames(moved)} moved to phase 2.` : ''}`.trim();
}

function clientView({ config, proposal, accountId, notice = null, deal = null }) {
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
    applied: appliedText(deal),
    offers: clientOffers(proposal),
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
  const deal = proposal?.status === 'approved' ? await getDealForRequest(requestKey) : null;
  return clientView({ config, proposal, accountId, notice, deal });
}

// Put the approver on the native approval and wait until JSM lists them (it updates within a few seconds).
async function seatApprover(requestKey, accountId) {
  await jira.app(route`/rest/api/3/issue/${requestKey}`, { method: 'PUT', body: { fields: { [await approversFieldId()]: [{ accountId }] } } });
  for (let i = 0; i < 12; i += 1) {
    const res = await jira.app(route`/rest/servicedeskapi/request/${requestKey}/approval`);
    const pending = (res.values || []).find((a) => a.finalDecision === 'pending');
    if (pending && (pending.approvers || []).some((a) => a.approver?.accountId === accountId)) return pending.id;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('Jira did not add you to the approval in time. Please try again.');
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

// Record the decision: check the plan is unchanged, then record the native JSM approval as the approver (offline
// impersonation) and queue the deal. Used by a client tap, a client accepting a counter-offer, and the agency
// accepting the client's binding offer.
export async function recordApproval({ config, proposal, accountId, optionId, who, message, rollback = proposal }) {
  const option = internalOptionFor(proposal, optionId);
  if (!option) throw new Error('That option is no longer available.');
  const check = await checkFresh(config, proposal, who);
  if (!check.fresh) return { stale: true, proposal: check.proposal };

  const requestKey = proposal.requestKey;
  const chosen = { ...proposal, chosenOptionId: optionId, chosenAt: new Date().toISOString(), chosenBy: accountId };
  await saveProposal(chosen); // the executor (F7) reads the choice when the approval event arrives
  const fieldId = await approversFieldId();
  const unseat = () => jira.app(route`/rest/api/3/issue/${requestKey}`, { method: 'PUT', body: { fields: { [fieldId]: [] } } });
  let approvalId;
  try {
    approvalId = await seatApprover(requestKey, accountId);
    await jira.as(accountId)(route`/rest/servicedeskapi/request/${requestKey}/approval/${approvalId}`, { method: 'POST', body: { decision: 'approve' } });
  } catch (e) {
    await saveProposal({ ...rollback }); // nothing was agreed: back to where the negotiation stood
    await unseat().catch(() => {});
    throw new Error(`Jira did not accept the approval: ${e.message}`);
  }
  const approved = { ...chosen, status: 'approved', decidedAt: new Date().toISOString(), approvalId: String(approvalId) };
  await saveProposal(approved);
  // Apply the deal now; the issue trigger also enqueues it, and the executor runs once per approval id.
  await enqueueDeal({ requestKey, approvalId, source: 'portal' });
  const picked = approved.clientOptions.find((c) => c.id === optionId);
  await comment(requestKey, `${message || `${who} approved`}: ${picked.title}. ${picked.priceLine} Your agency is updating the plan and the contract.`, true);
  return { stale: false, proposal: approved };
}

// One tap on a listed option, at its listed price. Any open offer is closed by the decision.
export async function approveOption({ requestKey, accountId, optionId }) {
  const { config, proposal, who } = await guard({ requestKey, accountId });
  if (proposal.status === 'approved') {
    if (proposal.chosenOptionId === optionId) return clientView({ config, proposal, accountId });
    throw new Error('An option was already approved for this request.');
  }
  if (proposal.status !== 'sent') return clientView({ config, proposal, accountId });
  const open = openOffer(proposal);
  const base = open ? closeOpenOffer(proposal, open.by === 'client' ? 'withdrawn' : 'declined') : proposal;
  const result = await recordApproval({ config, proposal: base, accountId, optionId, who, rollback: proposal });
  return clientView({ config, proposal: result.proposal, accountId, notice: result.stale ? 'stale' : null });
}

// The client offers a different amount for one option. The offer is binding: if the agency accepts, it is agreed.
export async function makeOffer({ requestKey, accountId, optionId, price, note }) {
  const { config, proposal, who } = await guard({ requestKey, accountId });
  if (proposal.status !== 'sent') return clientView({ config, proposal, accountId });
  const option = proposal.clientOptions.find((c) => c.id === optionId);
  if (!option) throw new Error('That option is no longer available.');
  if (option.kind === 'defer') throw new Error('This option costs nothing now, so there is nothing to offer on.');
  const amount = checkPrice(price, 'Your offer');
  if (amount === option.priceDelta) throw new Error(`That is already the price. Tap Approve to accept ${usd(amount)}.`);
  const text = cleanNote(note);
  const next = addOffer(proposal, { optionId, by: 'client', accountId, name: who, price: amount, listPrice: option.priceDelta, note: text });
  await saveProposal(next);
  await comment(requestKey, `${who} offered ${usd(amount)} for "${option.title}" (listed at ${usd(option.priceDelta)}).${text ? ` Their note: "${text}"` : ''} Waiting for the agency to accept or counter.`, true);
  return clientView({ config, proposal: next, accountId });
}

// The client answers the agency's counter-offer: accept it (agreed at that price) or decline it.
export async function answerCounter({ requestKey, accountId, accept }) {
  const { config, proposal, who } = await guard({ requestKey, accountId });
  if (proposal.status !== 'sent') return clientView({ config, proposal, accountId });
  const open = openOffer(proposal);
  if (!open || open.by !== 'agency') throw new Error('There is no counter-offer to answer.');
  if (!accept) {
    const next = closeOpenOffer(proposal, 'declined');
    await saveProposal(next);
    await comment(requestKey, `${who} declined the counter-offer of ${usd(open.price)}. The listed options still stand.`, true);
    return clientView({ config, proposal: next, accountId });
  }
  const agreed = closeOpenOffer(withAgreedPrice(proposal, open.optionId, open.price), 'accepted');
  const result = await recordApproval({ config, proposal: agreed, accountId, optionId: open.optionId, who, message: `${who} accepted the counter-offer`, rollback: proposal });
  return clientView({ config, proposal: result.proposal, accountId, notice: result.stale ? 'stale' : null });
}

// None of the options work: decline the native approval as the approver and pass the note to the agency.
export async function declineOptions({ requestKey, accountId, note }) {
  const { config, proposal, who } = await guard({ requestKey, accountId });
  if (proposal.status !== 'sent') return clientView({ config, proposal, accountId });
  const approvalId = await seatApprover(requestKey, accountId);
  await jira.as(accountId)(route`/rest/servicedeskapi/request/${requestKey}/approval/${approvalId}`, { method: 'POST', body: { decision: 'decline' } });
  const text = String(note || '').trim().slice(0, 1000);
  const declined = { ...closeOpenOffer(proposal, 'withdrawn'), status: 'declined', decidedAt: new Date().toISOString(), declineNote: text };
  await saveProposal(declined);
  await comment(requestKey, `${who} declined the options.${text ? ` Their note: "${text}"` : ''}`, true);
  return clientView({ config, proposal: declined, accountId });
}
