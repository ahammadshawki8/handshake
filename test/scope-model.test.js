import { toItem, dependsOnOf, isPlanItem, planHash, scopeSummary, OPTIONAL_LABEL } from '../src/lib/scope-model';
import { TASKS, LINKS, SAMPLE } from '../src/lib/sample-data';

const issue = (key, { h = 4, cat = 'new', labels = [], blockedBy = [], blocks = [], level = 0 } = {}) => ({
  key,
  fields: {
    summary: key,
    timeoriginalestimate: h === null ? null : h * 3600,
    status: { name: cat, statusCategory: { key: cat } },
    labels,
    priority: { name: 'Medium' },
    issuetype: { hierarchyLevel: level },
    issuelinks: [
      ...blockedBy.map((k) => ({ type: { name: 'Blocks' }, inwardIssue: { key: k } })),
      ...blocks.map((k) => ({ type: { name: 'Blocks' }, outwardIssue: { key: k } })),
      { type: { name: 'Relates' }, inwardIssue: { key: 'IGNORED-1' } },
    ],
  },
});

const items = () => [
  toItem(issue('A-1', { h: 8, labels: [OPTIONAL_LABEL] })),
  toItem(issue('A-2', { h: 10, blockedBy: ['A-1'] })),
  toItem(issue('A-3', { h: 6, cat: 'done' })),
];
const deal = { price: 3000, rate: 30 };

describe('toItem', () => {
  test('reads estimate in hours, optional label and status category', () => {
    const it = toItem(issue('X-1', { h: 2.5, labels: [OPTIONAL_LABEL], cat: 'indeterminate' }));
    expect(it).toMatchObject({ key: 'X-1', estimateH: 2.5, optional: true, statusCategory: 'indeterminate' });
  });

  test('a missing estimate stays null instead of zero', () => {
    expect(toItem(issue('X-2', { h: null })).estimateH).toBeNull();
  });

  test('dependencies come only from inward Blocks links', () => {
    expect(dependsOnOf(issue('X-3', { blockedBy: ['X-9', 'X-1'], blocks: ['X-5'] }))).toEqual(['X-1', 'X-9']);
  });

  test('epics and sub-tasks are not plan items', () => {
    expect(isPlanItem(issue('E-1', { level: 1 }))).toBe(false);
    expect(isPlanItem(issue('S-1', { level: -1 }))).toBe(false);
    expect(isPlanItem(issue('T-1'))).toBe(true);
  });
});

describe('planHash (stale detection)', () => {
  test('is stable for the same plan in any order', () => {
    const a = items();
    expect(planHash(a, deal)).toBe(planHash([...a].reverse(), deal));
  });

  test('changes when an item starts', () => {
    const before = items();
    const after = items();
    after[0] = { ...after[0], statusCategory: 'indeterminate' };
    expect(planHash(after, deal)).not.toBe(planHash(before, deal));
  });

  test('changes when an estimate, the optional flag, a dependency, the rate or the item set changes', () => {
    const base = planHash(items(), deal);
    const tweak = (fn) => {
      const x = items();
      fn(x);
      return planHash(x, deal);
    };
    expect(tweak((x) => (x[1].estimateH = 11))).not.toBe(base);
    expect(tweak((x) => (x[0].optional = false))).not.toBe(base);
    expect(tweak((x) => (x[1].dependsOn = []))).not.toBe(base);
    expect(tweak((x) => x.pop())).not.toBe(base);
    expect(planHash(items(), { price: 3000, rate: 31 })).not.toBe(base);
  });

  test('ignores renames and reassignments, which do not affect any trade', () => {
    const x = items();
    x[0] = { ...x[0], summary: 'Renamed', assignee: { accountId: 'someone' }, priority: 'High' };
    expect(planHash(x, deal)).toBe(planHash(items(), deal));
  });
});

describe('scopeSummary', () => {
  test('totals hours, optional hours and budget hours, and lists missing estimates', () => {
    const x = [...items(), toItem(issue('A-4', { h: null }))];
    expect(scopeSummary(x, deal)).toEqual({ count: 4, missingEstimates: ['A-4'], totalH: 24, optionalH: 8, optionalCount: 1, budgetH: 100 });
  });
});

describe('sample data', () => {
  test('fills the fixed price exactly: 100 h at USD 30 is USD 3,000', () => {
    expect(TASKS.reduce((s, t) => s + t.h, 0) * SAMPLE.rate).toBe(SAMPLE.price);
  });

  test('only Blog and Newsletter add up to the 12 h request among swappable tasks', () => {
    // Swappable: optional, not started, and nothing required depends on it (Payment form is blocked by Checkout).
    const dependedOn = new Set(LINKS.map(([blocker]) => blocker));
    const pool = TASKS.filter((t) => t.optional && !t.status && !dependedOn.has(t.id));
    const exact = [];
    for (let mask = 1; mask < 1 << pool.length; mask += 1) {
      const pick = pool.filter((_, i) => mask & (1 << i));
      if (pick.reduce((s, t) => s + t.h, 0) === 12) exact.push(pick.map((t) => t.id).sort().join('+'));
    }
    expect(exact).toEqual(['blog+newsletter']);
  });
});
