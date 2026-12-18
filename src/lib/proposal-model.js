import { usd, joinNames } from './solver';

// What the client sees (Plan.md rule 8): plain words and the price difference only.
// No hours, no hourly rate, no internal terms such as "estimate" or "scope".
// Ids are neutral (option-1, option-2...) so no internal Jira key reaches the client; the proposal maps them back.
export function clientOption(option, { price, laterPhase = 'Phase 2', index = 0 }) {
  const names = joinNames(option.swapped.map((s) => s.summary));
  const total = price + option.price;
  const priceLine = option.price > 0 ? `Adds ${usd(option.price)}. New total ${usd(total)}.` : `Your price stays ${usd(price)}.`;
  const later = laterPhase.toLowerCase();
  const copy = {
    pay: { title: `Add it for ${usd(option.price)}`, detail: 'We build it now. Everything else stays as planned.' },
    swap: { title: `Swap it for ${names}`, detail: `We build it now. ${names} ${option.swapped.length > 1 ? 'move' : 'moves'} to ${later}.` },
    mix: { title: `Swap it for ${names}, and pay the rest`, detail: `We build it now. ${names} ${option.swapped.length > 1 ? 'move' : 'moves'} to ${later}.` },
    defer: { title: `Plan it for ${later}`, detail: `We build it in ${later}. Nothing changes now.` },
  }[option.kind];
  return { id: `option-${index + 1}`, kind: option.kind, title: copy.title, detail: copy.detail, priceLine, priceDelta: option.price, newTotal: total };
}

export const clientOptions = (options, ctx) => options.map((o, index) => clientOption(o, { ...ctx, index }));

// The internal option behind a client choice.
export function internalOptionFor(proposal, clientId) {
  const i = (proposal.clientOptions || []).findIndex((c) => c.id === clientId);
  return i >= 0 ? proposal.options[i] : null;
}
