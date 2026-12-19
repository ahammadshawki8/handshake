import { usd, joinNames } from './solver';

// What the client sees (Plan.md rule 8): plain words and the price difference only.
// No hours, no hourly rate, no internal terms such as "estimate" or "scope".
// Ids are neutral (option-1, option-2...) so no internal Jira key reaches the client; the proposal maps them back.
export function clientOption(option, { price, laterPhase = 'Phase 2', index = 0 }) {
  const names = joinNames(option.swapped.map((s) => s.summary));
  const total = price + option.price;
  const priceLine = option.price > 0 ? `Adds ${usd(option.price)}. New total ${usd(total)}.` : `Your price stays ${usd(price)}.`;
  const later = laterPhase.toLowerCase();
  // The words follow the deal, not the solver's label: a swap the agency priced reads as "swap and pay".
  const kind = option.kind === 'swap' && option.price > 0 ? 'mix' : option.kind === 'mix' && !(option.price > 0) ? 'swap' : option.kind;
  const copy = {
    pay: { title: option.price > 0 ? `Add it for ${usd(option.price)}` : 'Add it at no extra cost', detail: 'We build it now. Everything else stays as planned.' },
    swap: { title: `Swap it for ${names}`, detail: `We build it now. ${names} ${option.swapped.length > 1 ? 'move' : 'moves'} to ${later}.` },
    mix: { title: `Swap it for ${names}, and pay the rest`, detail: `We build it now. ${names} ${option.swapped.length > 1 ? 'move' : 'moves'} to ${later}.` },
    defer: { title: `Plan it for ${later}`, detail: `We build it in ${later}. Nothing changes now.` },
  }[kind];
  const out = {
    id: `option-${index + 1}`,
    kind: option.kind,
    title: copy.title,
    detail: copy.detail,
    priceLine,
    priceDelta: option.price,
    newTotal: total,
    // The client can offer a different amount on anything that costs money now.
    negotiable: option.kind !== 'defer' && option.price > 0,
  };
  if (option.terms) out.terms = option.terms;
  return out;
}

export const clientOptions = (options, ctx) => options.map((o, index) => clientOption(o, { ...ctx, index }));

// The internal option behind a client choice.
export function internalOptionFor(proposal, clientId) {
  const i = (proposal.clientOptions || []).findIndex((c) => c.id === clientId);
  return i >= 0 ? proposal.options[i] : null;
}

// A small copy of the plan kept with each proposal, so a stale approval can say what moved.
export const planSnapshot = (items) =>
  items.map((i) => ({ key: i.key, summary: i.summary, estimateH: i.estimateH, status: i.status, statusCategory: i.statusCategory, optional: i.optional, versions: i.versions || [] }));

// What changed between the plan a proposal was built on and the live plan, in words for the agency.
export function describePlanChanges(before = [], after = []) {
  const was = Object.fromEntries(before.map((i) => [i.key, i]));
  const now = Object.fromEntries(after.map((i) => [i.key, i]));
  const out = [];
  for (const i of after) {
    const b = was[i.key];
    if (!b) {
      out.push(`${i.summary} was added`);
      continue;
    }
    if (b.statusCategory !== i.statusCategory) out.push(`${i.summary} moved to ${i.status}`);
    if (b.estimateH !== i.estimateH) out.push(`${i.summary} was re-estimated from ${b.estimateH} h to ${i.estimateH} h`);
    if (b.optional !== i.optional) out.push(`${i.summary} is now ${i.optional ? 'optional' : 'required'}`);
    if ((b.versions || []).join() !== (i.versions || []).join()) out.push(`${i.summary} changed phase`);
  }
  for (const b of before) if (!now[b.key]) out.push(`${b.summary} was removed`);
  return out;
}

// ---- Negotiation (offers and counter-offers on one sent proposal) ----
// Offer: { n, optionId (client id), by: 'client' | 'agency', accountId, name, price, note, at,
//          status: 'open' | 'countered' | 'accepted' | 'declined' | 'withdrawn' }
// At most one offer is open at a time: a new one closes the open one (a reply counters it, a second offer from
// the same side replaces it).

export const MAX_PRICE = 1000000;

// A price someone typed: a finite amount in whole cents, from zero up to MAX_PRICE.
export function checkPrice(value, label = 'The price') {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0 || n > MAX_PRICE) throw new Error(`${label} must be an amount between 0 and ${MAX_PRICE.toLocaleString('en-US')}.`);
  return Math.round(n * 100) / 100;
}

export const cleanNote = (note, max = 500) => String(note || '').replace(/\s+/g, ' ').trim().slice(0, max);

export const openOffer = (proposal) => (proposal?.offers || []).find((o) => o.status === 'open') || null;

export function addOffer(proposal, offer, at = new Date().toISOString()) {
  const offers = (proposal.offers || []).map((o) => (o.status === 'open' ? { ...o, status: o.by === offer.by ? 'withdrawn' : 'countered' } : o));
  offers.push({ ...offer, n: offers.length + 1, at, status: 'open' });
  return { ...proposal, offers };
}

export function closeOpenOffer(proposal, status, at = new Date().toISOString()) {
  return { ...proposal, offers: (proposal.offers || []).map((o) => (o.status === 'open' ? { ...o, status, closedAt: at } : o)) };
}

// Set one option's price (the agency's edit before sending, or the price both sides agreed). The solver's figure
// stays as suggestedPrice, so the ledger can show what was negotiated.
export function repriceOption(option, price) {
  return { ...option, suggestedPrice: option.suggestedPrice ?? option.price, price: option.kind === 'defer' ? 0 : price };
}

export function withAgreedPrice(proposal, clientId, price, { laterPhase } = {}) {
  const i = (proposal.clientOptions || []).findIndex((c) => c.id === clientId);
  if (i < 0) throw new Error('That option is no longer available.');
  const options = proposal.options.map((o, j) => (j === i ? repriceOption(o, price) : o));
  const clientOptionsNext = proposal.clientOptions.map((c, j) => (j === i ? clientOption(options[j], { price: proposal.price, laterPhase, index: j }) : c));
  return { ...proposal, options, clientOptions: clientOptionsNext };
}

// What a client may see of the negotiation: amounts, notes and who said what, in their words.
export function clientOffers(proposal) {
  const titleOf = Object.fromEntries((proposal.clientOptions || []).map((c) => [c.id, c.title]));
  return (proposal.offers || []).map((o) => ({
    n: o.n,
    by: o.by,
    name: o.by === 'client' ? o.name : 'Your agency',
    optionId: o.optionId,
    optionTitle: titleOf[o.optionId] || '',
    price: o.price,
    listPrice: o.listPrice,
    note: o.note || '',
    reply: o.reply || '',
    at: o.at,
    status: o.status,
  }));
}

// Past deals on a project: how far agreed prices moved from Handshake's suggestion. A hint for a counter-offer.
export function pastPricing(entries = []) {
  const priced = entries.filter((e) => e.kind !== 'goodwill' && Number(e.suggestedUSD) > 0);
  if (!priced.length) return { deals: 0, ratio: null };
  const ratio = priced.reduce((s, e) => s + Number(e.paidUSD || 0) / Number(e.suggestedUSD), 0) / priced.length;
  return { deals: priced.length, ratio: Math.round(ratio * 1000) / 1000 };
}
