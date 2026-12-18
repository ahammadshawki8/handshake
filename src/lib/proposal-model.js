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
