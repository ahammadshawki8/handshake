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
  for (const c of client) expect(Object.keys(c).sort()).toEqual(['detail', 'id', 'kind', 'newTotal', 'priceDelta', 'priceLine', 'title']);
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
