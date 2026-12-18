import { findTrades, explainItem, evaluateSwap, paretoFilter, toleranceFor, dependentClosure, dependentsIndex } from '../src/lib/solver';
import { TASKS, LINKS, SAMPLE } from '../src/lib/sample-data';

// The Northwind sample as live plan items: NWB-1..NWB-13 in TASKS order.
const keyOf = Object.fromEntries(TASKS.map((t, i) => [t.id, `NWB-${i + 1}`]));
function northwind(overrides = {}) {
  return TASKS.map((t) => ({
    key: keyOf[t.id],
    summary: t.summary,
    estimateH: t.h,
    status: t.status || 'To Do',
    statusCategory: t.status || 'new',
    optional: Boolean(t.optional),
    priority: t.priority,
    dependsOn: LINKS.filter(([, blocked]) => blocked === t.id).map(([blocker]) => keyOf[blocker]),
    versions: ['Phase 1'],
    assignee: null,
    ...(overrides[t.id] || {}),
  }));
}
const multilingual = { summary: 'Multilingual support', estimateH: 12 };
const rate = SAMPLE.rate;
const titles = (r) => r.options.map((o) => o.title);

describe('golden journey (Plan.md section 7)', () => {
  const result = findTrades({ items: northwind(), request: multilingual, rate });

  test('offers exactly the four options from the journey', () => {
    expect(titles(result)).toEqual(['Pay USD 360', 'Swap Blog and Newsletter signup', 'Swap Blog and pay USD 120', 'Do it in Phase 2']);
  });

  test('the swap is exact and costs nothing', () => {
    const swap = result.options.find((o) => o.kind === 'swap');
    expect(swap).toMatchObject({ releasedH: 12, price: 0, gapH: 0 });
    expect(swap.swapped.map((s) => s.key)).toEqual([keyOf.blog, keyOf.newsletter]);
  });

  test('the mix keeps the newsletter and charges for its 4 hours', () => {
    const mix = result.options.find((o) => o.kind === 'mix');
    expect(mix).toMatchObject({ releasedH: 8, payH: 4, price: 120, gapH: 0 });
  });

  test('the Payment form is reported as blocked because Checkout depends on it', () => {
    const payment = result.blocked.find((b) => b.key === keyOf.payment);
    expect(payment.reasons.map((r) => r.text)).toEqual(['Online checkout depends on Payment form.']);
  });
});

describe('dependency closure', () => {
  test('follows dependents transitively', () => {
    const { keys } = dependentClosure(keyOf.payment, dependentsIndex(northwind()));
    expect(keys).toEqual([keyOf.payment, keyOf.checkout, keyOf.launch]);
  });

  test('explains a long chain in plain words', () => {
    // Make Checkout optional: now Launch (required) is the blocker, two steps away.
    const items = northwind({ checkout: { optional: true } });
    const e = explainItem(items, keyOf.payment);
    expect(e.swappable).toBe(false);
    expect(e.reasons.map((r) => r.text)).toContain('Launch and QA depends on Online checkout, which depends on Payment form.');
  });

  test('an optional task whose dependents are all optional and unstarted can go, and takes them along', () => {
    const items = northwind({ checkout: { optional: true }, launch: { optional: true } });
    const e = explainItem(items, keyOf.payment);
    expect(e.swappable).toBe(true);
    expect(e.closure).toEqual([keyOf.payment, keyOf.checkout, keyOf.launch]);
    const manual = evaluateSwap({ items, keys: [keyOf.payment], request: multilingual, rate });
    expect(manual.ok).toBe(true);
    expect(manual.pulledIn.map((p) => p.key)).toEqual([keyOf.checkout, keyOf.launch]);
  });
});

describe('never trades started or finished work', () => {
  test('in progress and done tasks are not candidates, with the reason', () => {
    const items = northwind({ blog: { statusCategory: 'indeterminate', status: 'In Progress' }, newsletter: { statusCategory: 'done' } });
    const r = findTrades({ items, request: multilingual, rate });
    const keys = r.options.flatMap((o) => o.swapped.map((s) => s.key));
    expect(keys).not.toContain(keyOf.blog);
    expect(keys).not.toContain(keyOf.newsletter);
    expect(r.blocked.find((b) => b.key === keyOf.blog).reasons[0].code).toBe('started');
  });

  test('the stale-approval scenario: once the blog starts, the options change', () => {
    const before = findTrades({ items: northwind(), request: multilingual, rate });
    const after = findTrades({ items: northwind({ blog: { statusCategory: 'indeterminate' } }), request: multilingual, rate });
    expect(titles(after)).not.toEqual(titles(before));
    expect(titles(after)).not.toContain('Swap Blog and Newsletter signup');
  });

  test('tasks already moved to Phase 2 are out of scope', () => {
    const items = northwind({ blog: { versions: ['Phase 2'] } });
    expect(explainItem(items, keyOf.blog).reasons[0].code).toBe('later-phase');
    expect(findTrades({ items, request: multilingual, rate }).candidates.map((c) => c.key)).not.toContain(keyOf.blog);
  });

  test('a required task cannot be swapped', () => {
    const r = evaluateSwap({ items: northwind(), keys: [keyOf.home], request: multilingual, rate });
    expect(r.ok).toBe(false);
    expect(r.blocked[0].reasons.map((x) => x.code)).toEqual(['required', 'started']);
  });
});

describe('empty candidate set', () => {
  test('only Pay and Defer are offered', () => {
    const items = northwind(Object.fromEntries(TASKS.map((t) => [t.id, { optional: false }])));
    const r = findTrades({ items, request: multilingual, rate });
    expect(r.options.map((o) => o.kind)).toEqual(['pay', 'defer']);
    expect(r.candidates).toEqual([]);
  });
});

describe('swaps within tolerance, mixes below it', () => {
  test('tolerance is 10% with a one hour floor', () => {
    expect(toleranceFor(12)).toBe(1.2);
    expect(toleranceFor(4)).toBe(1);
  });

  test('a small request swaps a single small task', () => {
    const r = findTrades({ items: northwind(), request: { summary: 'Gift cards', estimateH: 3 }, rate });
    const swap = r.options.find((o) => o.kind === 'swap');
    expect(swap.swapped.map((s) => s.key)).toEqual([keyOf.instagram]);
  });

  test('a request bigger than all optional work becomes a mix', () => {
    const r = findTrades({ items: northwind(), request: { summary: 'Mobile app', estimateH: 40 }, rate });
    expect(r.options.find((o) => o.kind === 'swap')).toBeUndefined();
    const mix = r.options.find((o) => o.kind === 'mix');
    expect(mix.releasedH).toBe(21); // Blog 8 + Newsletter 4 + Instagram 3 + Store locator 6
    expect(mix.price).toBe((40 - 21) * rate);
  });

  test('a hand-picked swap that releases too little is priced as a mix', () => {
    const r = evaluateSwap({ items: northwind(), keys: [keyOf.blog], request: multilingual, rate });
    expect(r.option).toMatchObject({ kind: 'mix', payH: 4, price: 120 });
  });
});

describe('options are Pareto-optimal and capped', () => {
  test('a dominated option is removed, Defer is always kept', () => {
    const opts = [
      { kind: 'pay', price: 360, valueLost: 0 },
      { kind: 'swap', price: 0, valueLost: 4 },
      { kind: 'mix', price: 200, valueLost: 5 }, // worse than the swap on both
      { kind: 'defer', price: 0, valueLost: 0 },
    ];
    expect(paretoFilter(opts).map((o) => o.kind)).toEqual(['pay', 'swap', 'defer']);
  });

  test('never more than four options, and maxPay hides what the client cannot afford', () => {
    const r = findTrades({ items: northwind(), request: multilingual, rate, maxPay: 100 });
    expect(r.options.length).toBeLessThanOrEqual(4);
    expect(r.options.every((o) => o.price <= 100)).toBe(true);
  });

  test('is deterministic', () => {
    const a = findTrades({ items: northwind(), request: multilingual, rate });
    const b = findTrades({ items: [...northwind()].reverse(), request: multilingual, rate });
    expect(b.options).toEqual(a.options);
  });
});

describe('input checks', () => {
  test('refuses a request without an estimate', () => {
    expect(() => findTrades({ items: northwind(), request: { summary: 'x', estimateH: 0 }, rate })).toThrow(/estimate/);
  });
});
