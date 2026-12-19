import { jira, route } from './http';
import { getCurrentProposal, saveProposal } from './store';
import { assertDeskRequest } from './proposals';
import { recordApproval } from './client';
import { addOffer, closeOpenOffer, openOffer, withAgreedPrice, checkPrice, cleanNote } from './proposal-model';
import { usd } from './solver';

// The agency's side of a negotiation, from the Trade Board: accept the client's offer, counter it, or decline it.
// Every step is a public comment on the request, so the whole negotiation is on the record in Jira.

async function comment(requestKey, body) {
  await jira.app(route`/rest/servicedeskapi/request/${requestKey}/comment`, { method: 'POST', body: { public: true, body } });
}

async function clientOfferOn(config, requestKey) {
  assertDeskRequest(config, requestKey);
  const proposal = await getCurrentProposal(requestKey);
  if (!proposal || proposal.status !== 'sent') throw new Error('There is no open negotiation on this request.');
  const open = openOffer(proposal);
  if (!open || open.by !== 'client') throw new Error('There is no client offer waiting for an answer.');
  if (!(proposal.approverIds || []).includes(open.accountId)) throw new Error('The offer was made by someone who can no longer approve.');
  const option = proposal.clientOptions.find((c) => c.id === open.optionId);
  if (!option) throw new Error('The option the client offered on is no longer available.');
  return { proposal, open, option };
}

// Accept: the client's offer was binding, so this is the agreement. The approval is recorded in the client's name,
// exactly as if they had tapped Approve at that price, and the deal applies itself.
export async function acceptOffer({ config, requestKey }) {
  const { proposal, open } = await clientOfferOn(config, requestKey);
  const agreed = closeOpenOffer(withAgreedPrice(proposal, open.optionId, open.price), 'accepted');
  const result = await recordApproval({
    config,
    proposal: agreed,
    accountId: open.accountId,
    optionId: open.optionId,
    who: open.name,
    message: `Your agency accepted ${open.name}'s offer`,
    rollback: proposal,
  });
  return { stale: result.stale, status: result.proposal.status };
}

export async function counterOffer({ config, requestKey, price, note, accountId }) {
  const { proposal, open, option } = await clientOfferOn(config, requestKey);
  const amount = checkPrice(price, 'Your counter-offer');
  if (amount === open.price) throw new Error(`That is the client's own offer. Accept it instead.`);
  const text = cleanNote(note);
  const next = addOffer(proposal, { optionId: open.optionId, by: 'agency', accountId, name: 'Agency', price: amount, listPrice: option.priceDelta, note: text });
  await saveProposal(next);
  await comment(requestKey, `Your agency countered with ${usd(amount)} for "${option.title}".${text ? ` Their note: "${text}"` : ''} You can accept it, decline it or make another offer.`);
  return { status: next.status, offers: next.offers.length };
}

export async function declineOffer({ config, requestKey, note }) {
  const { proposal, open, option } = await clientOfferOn(config, requestKey);
  const text = cleanNote(note);
  const next = closeOpenOffer(proposal, 'declined');
  if (text) next.offers[next.offers.length - 1].reply = text;
  await saveProposal(next);
  await comment(requestKey, `Your agency declined the offer of ${usd(open.price)}. "${option.title}" stays at ${usd(option.priceDelta)}.${text ? ` Their note: "${text}"` : ''}`);
  return { status: next.status, offers: next.offers.length };
}
