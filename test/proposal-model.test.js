import { clientOptions, internalOptionFor } from '../src/lib/proposal-model';
import { findTrades } from '../src/lib/solver';
import { TASKS, LINKS, SAMPLE } from '../src/lib/sample-data';

const keyOf = Object.fromEntries(TASKS.map((t, i) => [t.id, `NWB-${i + 1}`]));
const items = TASKS.map((t) => ({
  key: keyOf[t.id], summary: t.summary, estimateH: t.h, statusCategory: t.status || 'new', optional: Boolean(t.optional),
  priority: t.priority, dependsOn: LINKS.filter(([, b]) => b === t.id).map(([a]) => keyOf[a]), versions: ['Phase 1'],
  assignee: { accountId: 'dev-1', displayName: 'Dev One' },
}));
const { options } = findTrades({ items, request: { summary: 'Multilingual support', estimateH: 12 }, rate: SAMPLE.rate });
const client = clientOptions(options, { price: SAMPLE.price });

test('client options read in plain words with the price difference', () => {
  expect(client.map((c) => c.title)).toEqual([
    'Add it for USD 360',
    'Swap it for Blog and Newsletter signup',
    'Swap it for Blog, and pay the rest',
    'Plan it for phase 2',
  ]);
  expect(client.map((c) => c.priceLine)).toEqual([
    'Adds USD 360. New total USD 3,360.',
    'Your price stays USD 3,000.',
    'Adds USD 120. New total USD 3,120.',
    'Your price stays USD 3,000.',
  ]);
});

test('client options never carry hours, the hourly rate, people or internal words (Plan.md rule 8)', () => {
  const text = JSON.stringify(client);
  for (const banned of ['estimate', 'hour', 'scope', 'rate', 'NWB-', 'Dev One', 'valueLost', 'releasedH', 'payH', 'swapped']) {
    expect(text.toLowerCase()).not.toContain(banned.toLowerCase());
  }
  expect(text).not.toMatch(/\b\d+(\.\d+)?\s?h\b/);
  expect(text).not.toContain('USD 30 ');
  for (const c of client) expect(Object.keys(c).sort()).toEqual(['detail', 'id', 'kind', 'negotiable', 'newTotal', 'priceDelta', 'priceLine', 'title']);
});

test('a client choice maps back to the internal option', () => {
  const proposal = { options, clientOptions: client };
  expect(client.map((c) => c.id)).toEqual(['option-1', 'option-2', 'option-3', 'option-4']);
  expect(internalOptionFor(proposal, 'option-2').id).toBe('swap:NWB-8+NWB-9');
  expect(internalOptionFor(proposal, 'option-9')).toBeNull();
});

import { planSnapshot, describePlanChanges } from '../src/lib/proposal-model';

test('describes what moved in the plan, for the stale-approval message', () => {
  const before = planSnapshot(items);
  const after = before.map((i) => (i.summary === 'Blog' ? { ...i, status: 'In Progress', statusCategory: 'indeterminate' } : i));
  expect(describePlanChanges(before, after)).toEqual(['Blog moved to In Progress']);
  const more = [...after.filter((i) => i.summary !== 'Instagram feed'), { key: 'NWB-99', summary: 'Gift cards', estimateH: 3, statusCategory: 'new', optional: false, versions: [] }];
  expect(describePlanChanges(before, more)).toEqual(['Blog moved to In Progress', 'Gift cards was added', 'Instagram feed was removed']);
  expect(describePlanChanges(before, before)).toEqual([]);
});

import { addOffer, closeOpenOffer, openOffer, withAgreedPrice, checkPrice, clientOffers, pastPricing, repriceOption } from '../src/lib/proposal-model';

const sent = { price: SAMPLE.price, options, clientOptions: client, offers: [] };

test('only options that cost money now can be negotiated', () => {
  expect(client.map((c) => c.negotiable)).toEqual([true, false, true, false]);
});

test('an offer, a counter and an acceptance keep one open offer at a time', () => {
  let p = addOffer(sent, { optionId: 'option-1', by: 'client', accountId: 'olivia', name: 'Olivia', price: 250, listPrice: 360 }, 't1');
  expect(openOffer(p)).toMatchObject({ n: 1, by: 'client', price: 250, status: 'open' });
  p = addOffer(p, { optionId: 'option-1', by: 'agency', accountId: 'mira', name: 'Agency', price: 300, listPrice: 360 }, 't2');
  expect(p.offers.map((o) => o.status)).toEqual(['countered', 'open']);
  p = addOffer(p, { optionId: 'option-1', by: 'agency', accountId: 'mira', name: 'Agency', price: 320, listPrice: 360 }, 't3');
  expect(p.offers.map((o) => o.status)).toEqual(['countered', 'withdrawn', 'open']);
  p = closeOpenOffer(p, 'accepted', 't4');
  expect(openOffer(p)).toBeNull();
  expect(clientOffers(p).map((o) => o.name)).toEqual(['Olivia', 'Your agency', 'Your agency']);
  expect(JSON.stringify(clientOffers(p))).not.toContain('mira');
});

test('an agreed price rewrites that option in plain words and keeps the suggestion', () => {
  const agreed = withAgreedPrice(sent, 'option-1', 300);
  expect(agreed.clientOptions[0]).toMatchObject({ id: 'option-1', title: 'Add it for USD 300', priceLine: 'Adds USD 300. New total USD 3,300.' });
  expect(agreed.options[0]).toMatchObject({ price: 300, suggestedPrice: 360 });
  expect(agreed.clientOptions[1]).toBe(sent.clientOptions[1]);
  const swapPriced = withAgreedPrice(sent, 'option-2', 50);
  expect(swapPriced.clientOptions[1].title).toBe('Swap it for Blog and Newsletter signup, and pay the rest');
  expect(repriceOption(options[3], 99).price).toBe(0);
  expect(() => withAgreedPrice(sent, 'option-9', 1)).toThrow();
});

test('typed prices are checked', () => {
  expect(checkPrice('250.555')).toBe(250.56);
  expect(() => checkPrice(-1)).toThrow();
  expect(() => checkPrice('abc')).toThrow();
  expect(() => checkPrice(5000000)).toThrow();
});

test('past pricing averages agreed against suggested', () => {
  expect(pastPricing([])).toEqual({ deals: 0, ratio: null });
  expect(pastPricing([{ kind: 'pay', paidUSD: 300, suggestedUSD: 360 }, { kind: 'mix', paidUSD: 120, suggestedUSD: 120 }, { kind: 'goodwill', absorbedUSD: 50 }])).toEqual({ deals: 2, ratio: 0.917 });
});
