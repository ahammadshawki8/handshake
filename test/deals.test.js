// The deal executor with Jira, Confluence and storage faked: idempotency, resume after a failure, and holds.
const mockMem = new Map();
const mockCalls = [];
let mockFailOnce = null;

jest.mock('@forge/events', () => ({ Queue: jest.fn().mockImplementation(() => ({ push: jest.fn() })) }));
jest.mock('../src/lib/http', () => {
  const respond = (method, path, opts) => {
    mockCalls.push(`${method} ${path}`);
    if (mockFailOnce && `${method} ${path}`.startsWith(mockFailOnce)) {
      mockFailOnce = null;
      throw new Error('Jira was busy');
    }
    if (path.endsWith('/versions')) return [{ id: '1', name: 'Phase 1' }, { id: '2', name: 'Phase 2' }];
    if (path.startsWith('/rest/api/3/project/')) return { key: 'NWB', id: '100' };
    if (path.includes('/createmeta/')) return { issueTypes: [{ id: '10', name: 'Task', hierarchyLevel: 0 }] };
    if (path.startsWith('/rest/api/3/issue/NWBCR-1')) return { fields: { summary: 'Can we add multilingual support?', reporter: { displayName: 'Sam' } } };
    if (method === 'POST' && path === '/rest/api/3/issue') return { key: 'NWB-14' };
    if (path.startsWith('/wiki/api/v2/pages/')) return { id: '500', spaceId: '9', _links: { base: 'https://x/wiki' } };
    if (method === 'POST' && path === '/wiki/api/v2/pages') return { id: '501', title: opts.body.title, _links: { base: 'https://x/wiki', webui: '/pages/501' } };
    return {};
  };
  const fn = (method) => async (path, opts = {}) => respond(opts.method || 'GET', path, opts);
  return {
    route: (s, ...v) => s.reduce((o, x, i) => o + x + (i < v.length ? v[i] : ''), ''),
    jira: { app: fn('GET') },
    confluence: { app: fn('GET') },
  };
});
jest.mock('../src/lib/store', () => {
  const get = async (k) => (mockMem.has(k) ? JSON.parse(JSON.stringify(mockMem.get(k))) : null);
  const set = async (k, v) => void mockMem.set(k, JSON.parse(JSON.stringify(v)));
  return {
    configForRequest: async () => ({ projectKey: 'NWB', price: 3000, rate: 30, approvers: [{ accountId: 'olivia', displayName: 'Olivia' }], contract: { pageId: '500', title: 'Statement of work' } }),
    getDeal: (id) => get(`deal#${id}`),
    saveDeal: (d) => set(`deal#${d.id}`, d),
    getCurrentProposal: () => get('proposal'),
    saveProposal: (p) => set('proposal', p),
    appendLedger: (e) => set(`ledger#${e.dealId}`, e),
    getCurrentBaseline: async () => ({ items: [{ key: 'NWB-8' }, { key: 'NWB-9' }] }),
  };
});
let mockLiveHash = 'h1';
jest.mock('../src/lib/trades', () => ({ loadPlan: async () => ({ items: [] }) }));
jest.mock('../src/lib/scope-model', () => ({ ...jest.requireActual('../src/lib/scope-model'), planHash: () => mockLiveHash }));
jest.mock('../src/lib/scope', () => ({ lockBaseline: async (config, opts) => { mockMem.set('lockOpts', opts); return { version: 3 }; } }));

const { applyDeal } = require('../src/lib/deals');

const option = {
  id: 'swap:NWB-8+NWB-9', kind: 'swap', title: 'Swap Blog and Newsletter signup', price: 0, payH: 0, releasedH: 12,
  swapped: [{ key: 'NWB-8', summary: 'Blog', estimateH: 8 }, { key: 'NWB-9', summary: 'Newsletter signup', estimateH: 4 }],
};
const proposal = (extra = {}) => ({
  id: 'p1', number: 1, requestKey: 'NWBCR-1', status: 'approved', chosenOptionId: 'option-1', chosenBy: 'olivia', planHash: 'h1', planItems: [],
  request: { summary: 'Multilingual support', estimateH: 12 },
  options: [option],
  clientOptions: [{ id: 'option-1', title: 'Swap it for Blog and Newsletter signup', detail: 'We build it now.', priceLine: 'Your price stays USD 3,000.' }],
  ...extra,
});
const writes = () => mockCalls.filter((c) => !c.startsWith('GET '));

beforeEach(() => {
  mockMem.clear();
  mockCalls.length = 0;
  mockFailOnce = null;
  mockLiveHash = 'h1';
});

test('applies the swap: task added, two tasks moved with comments, annex, ledger, baseline, client told', async () => {
  mockMem.set('proposal', proposal());
  const deal = await applyDeal({ requestKey: 'NWBCR-1', approvalId: 'A1' });
  expect(deal.status).toBe('applied');
  expect(deal.changes.map((c) => `${c.type} ${c.key}`)).toEqual(['added NWB-14', 'moved NWB-8', 'moved NWB-9']);
  expect(deal.annex.url).toBe('https://x/wiki/pages/501');
  expect(mockMem.get('ledger#A1')).toMatchObject({ kind: 'swap', paidUSD: 0, recoveredUSD: 360, swapped: ['NWB-8', 'NWB-9'] });
  expect(mockMem.get('proposal').applied).toBe(true);
  expect(writes().filter((c) => c === 'POST /rest/api/3/issue')).toHaveLength(1);
  // The new scope is the previous agreed tasks plus the added one, never other work that happens to exist.
  expect(mockMem.get('lockOpts').onlyKeys).toEqual(['NWB-8', 'NWB-9', 'NWB-14']);
});

test('idempotent: the same approval twice changes Jira only once', async () => {
  mockMem.set('proposal', proposal());
  await applyDeal({ requestKey: 'NWBCR-1', approvalId: 'A1' });
  const first = writes().length;
  const again = await applyDeal({ requestKey: 'NWBCR-1', approvalId: 'A1' });
  expect(again.status).toBe('applied');
  expect(writes().length).toBe(first);
});

test('a failure part way resumes without creating the task twice', async () => {
  mockMem.set('proposal', proposal());
  mockFailOnce = 'PUT /rest/api/3/issue/NWB-9';
  await expect(applyDeal({ requestKey: 'NWBCR-1', approvalId: 'A1' })).rejects.toThrow('busy');
  const deal = await applyDeal({ requestKey: 'NWBCR-1', approvalId: 'A1' });
  expect(deal.status).toBe('applied');
  expect(mockCalls.filter((c) => c === 'POST /rest/api/3/issue')).toHaveLength(1);
  expect(mockCalls.filter((c) => c === 'PUT /rest/api/3/issue/NWB-8')).toHaveLength(1);
});

test('holds and changes nothing when the plan moved after the approval (F6)', async () => {
  mockMem.set('proposal', proposal());
  mockLiveHash = 'h2';
  const deal = await applyDeal({ requestKey: 'NWBCR-1', approvalId: 'A1' });
  expect(deal.status).toBe('held');
  expect(deal.holdReason).toBe('stale');
  expect(writes().filter((c) => !c.includes('/comment'))).toEqual([]);
  // The PM reviews and applies anyway.
  const forced = await applyDeal({ requestKey: 'NWBCR-1', approvalId: 'A1', force: true });
  expect(forced.status).toBe('applied');
});

test('holds when JSM was approved without a choice in Handshake', async () => {
  mockMem.set('proposal', proposal({ status: 'sent', chosenOptionId: null }));
  const deal = await applyDeal({ requestKey: 'NWBCR-1', approvalId: 'A1' });
  expect(deal).toMatchObject({ status: 'held', holdReason: 'no-choice' });
});

test('the trigger racing ahead of the panel still applies a chosen proposal', async () => {
  mockMem.set('proposal', proposal({ status: 'sent' }));
  const deal = await applyDeal({ requestKey: 'NWBCR-1', approvalId: 'A1' });
  expect(deal.status).toBe('applied');
  expect(mockMem.get('proposal')).toMatchObject({ status: 'approved', applied: true });
});

test('a no-choice hold clears once the client chooses', async () => {
  mockMem.set('proposal', proposal({ status: 'sent', chosenOptionId: null }));
  expect((await applyDeal({ requestKey: 'NWBCR-1', approvalId: 'A1' })).status).toBe('held');
  mockMem.set('proposal', proposal());
  expect((await applyDeal({ requestKey: 'NWBCR-1', approvalId: 'A1' })).status).toBe('applied');
});

const { ledgerTotals, applyGoodwill } = require('../src/lib/deals');

test('ledger totals: covered work, cash paid, hours traded, deferrals and goodwill kept apart', () => {
  const entries = [
    { kind: 'swap', addedH: 12, releasedH: 12, paidUSD: 0 },
    { kind: 'mix', addedH: 12, releasedH: 8, paidUSD: 120 },
    { kind: 'defer', addedH: 6, releasedH: 0, paidUSD: 0 },
    { kind: 'goodwill', addedH: 2, releasedH: 0, paidUSD: 0, absorbedUSD: 60 },
  ];
  expect(ledgerTotals(entries, { price: 3000, rate: 30 })).toEqual({
    deals: 3, goodwillCount: 1, coveredUSD: 720, negotiatedOffUSD: 0, paidUSD: 120, tradedH: 20, deferredH: 6, goodwillUSD: 60, currentPriceUSD: 3120, originalPriceUSD: 3000,
  });
});

test('goodwill needs a reason before anything changes', async () => {
  await expect(applyGoodwill({ config: { projectKey: 'NWB', price: 3000, rate: 30 }, requestKey: 'NWBCR-1', summary: 'Favicon', estimateH: 1, reason: ' ' })).rejects.toThrow(/reason/);
  expect(writes()).toEqual([]);
});

import { negotiated } from '../src/lib/deals';

test('the annex says how the price was reached', () => {
  const offers = [
    { optionId: 'option-1', by: 'client', price: 250 },
    { optionId: 'option-1', by: 'agency', price: 320 },
    { optionId: 'option-1', by: 'client', price: 300 },
  ];
  expect(negotiated({ chosenOptionId: 'option-1', offers }, { price: 300, suggestedPrice: 360 })).toBe('Suggested at USD 360, agreed at USD 300 after 3 offers.');
  expect(negotiated({ chosenOptionId: 'option-1', offers: [] }, { price: 400, suggestedPrice: 360 })).toBe('Suggested at USD 360, agreed at USD 400.');
  expect(negotiated({ chosenOptionId: 'option-1', offers: [] }, { price: 360, suggestedPrice: 360 })).toBeNull();
  expect(negotiated({ chosenOptionId: 'option-1' }, { price: 360 })).toBeNull();
});

test('a negotiated discount is not counted as covered work', () => {
  const entries = [{ kind: 'pay', addedH: 12, releasedH: 0, paidUSD: 300, suggestedUSD: 360 }, { kind: 'pay', addedH: 12, releasedH: 0, paidUSD: 400, suggestedUSD: 360 }];
  const t = ledgerTotals(entries, { price: 3000, rate: 30 });
  expect(t.coveredUSD).toBe(660);
  expect(t.negotiatedOffUSD).toBe(60);
  expect(t.paidUSD).toBe(700);
});
